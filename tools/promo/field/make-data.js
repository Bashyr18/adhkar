/* Writes data.js for The Field: the 126 days as the app's chart shows them (build/field/chart.json, from chart.js) and, for every
   letter typed, the verses the app's own search leaves (web/js/quran-find.js).   node tools/promo/field/make-data.js */
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const ROOT = path.join(__dirname, '../../..'),
  JS = path.join(ROOT, 'web/js'),
  ASK = 'hearts find comfort';
const w = { performance, setTimeout, Promise, Map, Set, console };
w.window = w;
w.A = { ar: () => false, esc: (s) => s, fmtN: String };
vm.createContext(w);
const run = (c) => vm.runInContext(c, w),
  core = fs.readFileSync(path.join(JS, 'core.js'), 'utf8');
run(core.slice(core.indexOf('A.fold = function'), core.indexOf('/* ================= stats')));
for (const f of ['quran-index', 'quran-text', 'quran-en', 'quran-find'])
  run(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'));
(async () => {
  await w.A.find.load('x');
  const from = [0];
  w.QURAN.s.forEach((s) => from.push(from.at(-1) + s[3]));
  if (from.at(-1) !== 6236) throw Error('verses: ' + from.at(-1));
  const find = {};
  let was = '';
  for (let i = 2; i <= ASK.length; i++) {
    const at = w.A.find
        .search(ASK.slice(0, i))
        .list.map((x) => from[x.s - 1] + x.a - 1)
        .sort((a, b) => a - b),
      key = at.join();
    if (key !== was) find[ASK.slice(0, i)] = at;
    was = key;
  }
  const levels = JSON.parse(fs.readFileSync(path.join(ROOT, 'build/field/chart.json'))).levels.join('');
  if (levels.length !== 126) throw Error('days: ' + levels);
  fs.writeFileSync(
    path.join(__dirname, 'data.js'),
    '/* Written by make-data.js. Do not edit. */\nconst FIELD = ' + JSON.stringify({ levels, find }) + ';\n'
  );
  console.log(
    Object.entries(find)
      .map(([k, v]) => k + ' ' + v.length)
      .join(' · ')
  );
})();
