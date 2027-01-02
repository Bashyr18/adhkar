/* Tajwīd, tested over the whole Qurʾān: node tools/tajwid-check.js      (about a second)
   1. the muṣḥaf's own signs: the sukūn and the maddah are printed by its scholars, and must fall where a rule is read
   2. the count of every rule in all 6,236 verses, so that a change made for one word is seen wherever else it lands
   3. an independent reading of the same verses (github.com/cpfair/quran-tajweed, CC BY 4.0), when it is in
      build/tajwid: data/rules.json, and the text it was made from, text/quran-uthmani.txt (tanzil.net)
   4. each rule's words: both languages, its page in the book, and an example that holds it. */
'use strict';
const fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..'),
  rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
global.window = { A: {} };
new Function('window', rd('web/js/quran-text.js'))(window);
new Function('window', rd('web/js/tajwid.js'))(window);
const Q = window.QURAN_TEXT,
  T = window.A.tajwid;
let pass = 0,
  fail = 0;
const ok = (c, m) => {
  if (c) pass++;
  else {
    fail++;
    console.log('FAIL', m);
  }
};
const ALL = {};
for (const k in Q) ALL[k] = T.read(Q[k], k);
ok(Object.keys(ALL).length === 6236, 'every verse is read');

/* 1 */
{
  const LONGER = ['muttasil', 'munfasil', 'silaLong', 'lazim', 'lazimLetter'],
    NUN = ['izhar', 'izharOne', 'iqlab', 'idghamGhunnah', 'idghamPlain', 'ikhfa', 'lazimLetter'];
  const bad = { more: [], less: [], clear: [], hidden: [], out: [] };
  let atEnd = 0;
  for (const k in Q) {
    const L = T.letters(Q[k]);
    for (const m of ALL[k]) if (!(m.i >= 0 && m.j > m.i && m.j <= Q[k].length)) bad.out.push(k);
    L.forEach((x, n) => {
      const at = ALL[k].filter((m) => m.i === x.i),
        long = at.some((m) => LONGER.includes(m.r));
      if (x.m.includes('\u0653') && !long) {
        /* at the end of a verse the sign speaks of joining it to the next */
        if (L.slice(n + 1).some((y) => y.v || y.dbl)) bad.less.push(k);
        else atEnd++;
      }
      if (!x.m.includes('\u0653') && long) bad.more.push(k);
      if (x.c === 'ن' && !x.v && !x.dbl && n < L.length - 1) {
        const r = (at.find((m) => NUN.includes(m.r)) || {}).r || '';
        if (x.suk && !/^izhar/.test(r) && k !== '75:27') bad.clear.push(k);
        if (!x.suk && /^izhar/.test(r)) bad.hidden.push(k);
      }
    });
  }
  ok(!bad.out.length, 'every mark lies on letters of its verse: ' + bad.out.slice(0, 5));
  ok(!bad.less.length, 'a printed maddah is always a longer madd: ' + bad.less.slice(0, 5));
  ok(!bad.more.length, 'a longer madd always has its maddah: ' + bad.more.slice(0, 5));
  ok(atEnd === 58, 'fifty-eight verses end on a maddah that belongs to joining: ' + atEnd);
  ok(!bad.clear.length, 'a nūn printed with its sukūn is said clearly: ' + bad.clear.slice(0, 5));
  ok(!bad.hidden.length, 'a nūn printed without it never is: ' + bad.hidden.slice(0, 5));
}

/* 2 */
const WANT = {
  izhar: 3009,
  izharOne: 125,
  idghamGhunnah: 3933,
  idghamPlain: 1035,
  iqlab: 562,
  ikhfa: 5301,
  ikhfaMim: 496,
  idghamMim: 832,
  izharMim: 6154,
  ghunnah: 4945,
  qalqalah: 3834,
  natural: 34234,
  badal: 1853,
  muttasil: 1950,
  munfasil: 2899,
  sila: 1814,
  silaLong: 321,
  lazim: 104,
  lazimLetter: 44,
  arid: 4535,
  lin: 8,
  iwad: 911,
  lamSun: 2728,
  lamMoon: 5378,
  lamHeavy: 1990,
  lamLight: 714,
  raHeavy: 9608,
  raLight: 2785,
  idghamSame: 148,
  idghamKin: 62,
  idghamNear: 13,
  wasl: 13483,
  sakt: 5,
  imalah: 1,
  tashil: 1,
  ishmam: 1,
  sin: 2,
  sadSin: 1
};
{
  const n = {};
  for (const k in ALL) for (const m of ALL[k]) n[m.r] = (n[m.r] || 0) + 1;
  for (const r of new Set(Object.keys(n).concat(Object.keys(WANT))))
    ok(n[r] === WANT[r], r + ': ' + n[r] + ' places, ' + WANT[r] + ' expected');
  /* the places Ḥafṣ is known for, one by one */
  const at = (r) =>
    Object.keys(ALL)
      .filter((k) => ALL[k].some((m) => m.r === r))
      .join();
  ok(at('imalah') === '11:41', 'imālah is at 11:41: ' + at('imalah'));
  ok(at('tashil') === '41:44', 'tas-hīl is at 41:44: ' + at('tashil'));
  ok(at('ishmam') === '12:11', 'ishmām is at 12:11: ' + at('ishmam'));
}

/* 3 */
{
  const D = path.join(ROOT, 'build/tajwid/data/rules.json'),
    X = path.join(ROOT, 'build/tajwid/text/quran-uthmani.txt');
  if (!fs.existsSync(D) || !fs.existsSync(X)) console.log('note: the independent reading is not in build/tajwid');
  else {
    const text = {};
    for (const l of fs.readFileSync(X, 'utf8').split(/\r?\n/)) {
      const p = l.split('|');
      if (p.length === 3) text[p[0] + ':' + p[1]] = p[2];
    }
    const BASE = /[\u0622-\u0625\u0627-\u063a\u0641-\u064a\u0671]/,
      bases = (t) => [...t].filter((c) => BASE.test(c)).join(''),
      nth = (t, i) => bases(t.slice(0, i + 1)).length;
    /* rule: [theirs, ours, most places that may differ on their side, on ours]. The differences were read one by one:
       the book names ها and يا in هَـٰٓؤُلَآءِ and يَـٰٓـَٔادَمُ separated madd, and they call them joined; they do not mark
       the letter doubled in the next word of four places, nor the doubled lām of Allāhumma, nor every waṣl. */
    const SAME = [
      ['ikhfa', ['ikhfa'], 0, 0],
      ['iqlab', ['iqlab'], 0, 0],
      ['idghaam_ghunnah', ['idghamGhunnah'], 0, 0],
      ['idghaam_no_ghunnah', ['idghamPlain'], 0, 0],
      ['idghaam_shafawi', ['idghamMim'], 0, 0],
      ['ikhfa_shafawi', ['ikhfaMim'], 0, 0],
      ['qalqalah', ['qalqalah'], 0, 0],
      ['ghunnah', ['ghunnah'], 1, 0],
      ['madd_6', ['lazim', 'lazimLetter'], 0, 0],
      ['madd_246', ['arid', 'lin'], 0, 0],
      ['madd_munfasil', ['munfasil', 'silaLong'], 3, 51],
      ['madd_muttasil', ['muttasil'], 51, 4],
      ['lam_shamsiyyah', ['lamSun'], 5, 0],
      ['idghaam_mutajanisayn', ['idghamKin'], 0, 4],
      ['idghaam_mutaqaribayn', ['idghamNear'], 0, 0]
    ];
    const diff = {};
    let laid = 0;
    for (const d of JSON.parse(fs.readFileSync(D, 'utf8'))) {
      const k = d.surah + ':' + d.ayah;
      let t = text[k],
        off = 0;
      if (d.ayah === 1 && d.surah !== 1 && d.surah !== 9) {
        off = t.split(' ').slice(0, 4).join(' ').length + 1;
        t = t.slice(off);
      }
      /* 12:39 and 12:41 are written with one letter more or less, so their places cannot be laid side by side */
      if (bases(t) !== bases(Q[k])) {
        ok(k === '12:39' || k === '12:41', 'the two texts have the same letters: ' + k);
        continue;
      }
      laid++;
      for (const [theirs, ours] of SAME) {
        const a = new Set(d.annotations.filter((x) => x.rule === theirs).map((x) => nth(t, x.start - off))),
          b = new Set(ALL[k].filter((m) => ours.includes(m.r)).map((m) => nth(Q[k], m.i))),
          s = (diff[theirs] = diff[theirs] || { a: [], b: [] });
        for (const x of a) if (!b.has(x)) s.a.push(k);
        for (const x of b) if (!a.has(x)) s.b.push(k);
      }
    }
    ok(laid === 6234, 'laid beside the independent reading: ' + laid + ' verses');
    for (const [r, , a, b] of SAME)
      ok(
        diff[r].a.length <= a && diff[r].b.length <= b,
        r +
          ' differs: theirs ' +
          diff[r].a.length +
          ' ' +
          diff[r].a.slice(0, 6) +
          ' ours ' +
          diff[r].b.length +
          ' ' +
          diff[r].b.slice(0, 6)
      );
  }
}
/* 4. every ﴿…﴾ Qurʾān quote inside v-tajwid.js must match QURAN_TEXT verbatim */
{
  const src = rd('web/js/v-tajwid.js'),
    allText = Object.values(Q).join('\n'),
    misses = [];
  for (const m of src.matchAll(/﴿([^﴾]+)﴾/g)) {
    for (const part of m[1].split(/\s*۝\s*/)) {
      if (!allText.includes(part)) misses.push(part);
    }
  }
  ok(!misses.length, 'every Qurʾān quote in v-tajwid.js matches QURAN_TEXT verbatim: ' + misses.join(', '));
}
console.log('tajwid: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
