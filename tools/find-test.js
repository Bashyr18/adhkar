/* Finding a verse as it is typed (web/js/quran-find.js): node tools/find-test.js
   What people type, in the spelling of today, by ear, by meaning and by place, against the verse it must bring. */
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const JS = path.join(__dirname, '../web/js');
const w = { performance, setTimeout, Promise, Map, Set, console };
w.window = w;
w.A = { ar: () => false, esc: (s) => s, fmtN: String };
vm.createContext(w);
const run = (code) => vm.runInContext(code, w);
/* the app's own folding, not a copy of it */
const core = fs.readFileSync(path.join(JS, 'core.js'), 'utf8');
run(core.slice(core.indexOf('A.fold = function'), core.indexOf('/* ================= stats')));
for (const f of ['quran-index', 'quran-text', 'quran-en', 'quran-find'])
  run(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'));
let ok = 0,
  bad = 0;
const check = (yes, what) => (yes ? ok++ : (bad++, console.log('FAIL', what)));
const key = (x) => x.s + ':' + x.a;
(async () => {
  const F = w.A.find;
  await F.load('x');
  /* with the app in Arabic, what is loaded for a question is all it needs: anything less and the search asks for ever */
  {
    const v = { performance, setTimeout, Promise, Map, Set, console };
    v.window = v;
    v.A = { ar: () => true, esc: (s) => s, fmtN: String, fold: w.A.fold };
    vm.createContext(v);
    for (const f of ['quran-index', 'quran-text', 'quran-en', 'quran-find'])
      vm.runInContext(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'), v);
    await v.A.find.load('رحمة');
    check(v.A.find.ready('رحمة'), 'Arabic letters are ready once loaded, the app in Arabic');
    await v.A.find.load('rahma');
    check(v.A.find.ready('rahma'), 'Latin letters are ready once loaded, the app in Arabic');
  }
  const first = (q, want, within = 1) => {
    const got = F.search(q).list.slice(0, within).map(key);
    check(got.includes(want), `${q} -> ${want}, got ${got.join(' ')}`);
  };
  /* today's spelling, the muṣḥaf's, and without hamzah or spaces */
  first('ان مع العسر يسرا', '94:6');
  first('انمعالعسريسرا', '94:6');
  first('إن مع العسر يسرا', '94:6');
  first('بسم الله الرحمن الرحيم', '1:1');
  first('بسماللهالرحمن', '1:1');
  first('الله لا إله إلا هو الحي القيوم', '2:255', 2);
  first('والعصر ان الانسان', '103:1');
  first('قل هو الله أحد', '112:1');
  first('وما خلقت الجن والإنس', '51:56');
  first('ولا تيأسوا من روح', '12:87');
  first('ربنا آتنا في الدنيا حسنة', '2:201', 2);
  /* by ear */
  first('bismillah', '1:1');
  first('qul huwallahu ahad', '112:1');
  first('inna maal usri yusra', '94:6', 2);
  first('alhamdulillahi rabbil alamin', '1:2', 2);
  first('fabi ayyi alai', '55:13', 3);
  first('la ilaha illa anta subhanaka', '21:87');
  /* by meaning, with a letter astray, and in another order */
  first('seek help through patience', '2:45', 2);
  first('patience prayer help', '2:45', 2);
  first('"with hardship comes ease"', '94:5');
  check(F.search('mercfy').list.length > 100, 'one letter astray still finds mercy');
  /* letter by letter there is always an answer, and never fewer verses for the shorter of two beginnings */
  for (const word of ['الصلاة', 'السماوات', 'إبراهيم', 'المؤمنون', 'الشيطان']) {
    let last = Infinity;
    for (let i = 3; i <= word.length; i++) {
      const n = F.search(word.slice(0, i)).list.length;
      check(n > 0, word.slice(0, i) + ' finds something');
      check(n <= last, word.slice(0, i) + ' is no wider than what it grew from');
      last = n;
    }
  }
  check(
    F.search('الص').words.some((x) => /ٱلصلوٰة/.test(x.t) && x.n > 50),
    'the letters so far offer the word they may become'
  );
  /* every word of the muṣḥaf finds its own verse, typed as it stands and without any mark (one verse in five) */
  let n = 0;
  for (const [k, t] of Object.entries(w.QURAN_TEXT)) {
    if (n++ % 5) continue;
    const words = t.split(' ').filter((x) => /[ء-ي]{2}/.test(F._.letters(x, '')));
    const x = words[n % words.length];
    if (x)
      check(
        F.search(x + ' ').list.some((v) => key(v) === k),
        `${x} finds ${k}`
      );
  }
  /* places */
  const at = (q, want) => {
    const p = F.place(q) || F.named(q);
    check((p && key(p)) === want, `${q} -> ${want}, got ${p && key(p)}`);
  };
  at('2:255', '2:255');
  at('٢:٢٥٥', '2:255');
  at('baqarah 255', '2:255');
  at('البقرة ٢٥٥', '2:255');
  at('surah yaseen 9', '36:9');
  at('kahf 10', '18:10');
  at('ayatul kursi', '2:255');
  at('آية الكرسي', '2:255');
  at('2:300', null);
  at('page 20', null);
  at('juz 3', null);
  for (const [q, s] of [
    ['yaseen', 36],
    ['baqara', 2],
    ['kahaf', 18],
    ['يس', 36],
    ['ال عمران', 3],
    ['rahman', 55]
  ])
    check(F.suras(q)[0]?.s === s, `${q} is sūrah ${s}`);
  /* nothing asked, nothing found */
  for (const q of ['', ' ', 'x', '1', '"', '...', 'zzzzqqqq', '<b>'])
    check(F.search(q).list.length === 0, 'no verse for ' + q);
  /* quick enough for every letter: the slowest of these on this computer */
  const t = performance.now();
  for (let i = 0; i < 20; i++) F.search(['ال', 'الر', 'man', 'the'][i % 4]);
  check((performance.now() - t) / 20 < 120, 'a letter is answered at once');
  console.log(`find: ${ok} passed, ${bad} failed`);
  process.exit(bad ? 1 : 0);
})();
