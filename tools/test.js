/* Engine tests: node tools/test.js
   1. prayer.js against published sunrise/sunset & qibla references
   2. prayer.js ↔ PrayerCalc.java parity (notifications/widgets use the Java engine)
   3. content integrity (every collection item resolves, Arabic present, no duplicate ids) */
'use strict';
const path = require('path'),
  fs = require('fs'),
  cp = require('child_process'),
  os = require('os');
const ROOT = path.join(__dirname, '..');
global.window = globalThis;
require(path.join(ROOT, 'web/js/prayer.js'));
require(path.join(ROOT, 'web/js/data.js'));
require(path.join(ROOT, 'web/js/cities.js'));
const P = globalThis.Prayer,
  D = globalThis.DATA;
let fail = 0,
  pass = 0;
const ok = (c, msg) => {
  if (c) pass++;
  else {
    fail++;
    console.log('FAIL', msg);
  }
};
const hm = (ms, tz) => new Date(ms).toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
const mins = (s) => +s.slice(0, 2) * 60 + +s.slice(3);

/* hadith: every narration carries its grade (Qurʾān āyāt and plain phrases are not graded) */
{
  require(path.join(ROOT, 'web/js/hadith.js'));
  Object.keys(globalThis.HADITH).forEach((k) => {
    if (!/^(quran|say):/.test(k)) ok(!!globalThis.HADITH[k].g, 'hadith has a grade: ' + k);
  });
}
/* what a button does is found by its name: a name given twice leaves one of the two buttons doing the other's work */
{
  const seen = {};
  for (const f of fs.readdirSync(path.join(ROOT, 'web/js')))
    for (const m of fs
      .readFileSync(path.join(ROOT, 'web/js', f), 'utf8')
      .matchAll(/^ {2}(A\.acts(?:\['[^']+'\]|\.\w+)|K\.\w+) = (?!K\.|A\.acts|null)/gm))
      (seen[m[1]] = seen[m[1]] || []).push(f);
  const twice = Object.keys(seen).filter((k) => seen[k].length > 1);
  ok(!twice.length, 'no action is defined twice: ' + twice.join(', '));
}
/* the version is defined once */
const [vName, vCode] = fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').replace(/\r/g, '').trim().split('\n');
ok(/^\d+\.\d+(\.\d+)?$/.test(vName) && /^\d+$/.test(vCode), 'VERSION holds a name and a code');
/* Android gives the page its room by --sat and --sab; env() is 0 there, so a screen measured by it goes under the clock */
ok(
  fs
    .readdirSync(path.join(ROOT, 'web'))
    .filter((f) => f.endsWith('.css'))
    .every((f) =>
      fs
        .readFileSync(path.join(ROOT, 'web', f), 'utf8')
        .split('\n')
        .every((l) => !/env\(safe-area/.test(l) || /--sa[tblr]/.test(l))
    ),
  "every screen keeps clear of the phone's own bars by --sat and --sab"
);
ok(
  !/versionCode|versionName/.test(fs.readFileSync(path.join(ROOT, 'android/AndroidManifest.xml'), 'utf8')),
  'the manifest does not carry its own version'
);
{
  const yml = fs.readFileSync(path.join(ROOT, 'ios/project.yml'), 'utf8');
  ok(
    yml.includes('MARKETING_VERSION: "' + vName + '"') && yml.includes('CURRENT_PROJECT_VERSION: "' + vCode + '"'),
    'ios/project.yml matches VERSION (' + vName + ' / ' + vCode + ')'
  );
}
/* the Arabic dictionary has one entry per English string */
{
  const src = fs.readFileSync(path.join(ROOT, 'web/js/i18n.js'), 'utf8'),
    seen = {},
    dup = [];
  const body = src.slice(src.indexOf('var D = {'), src.indexOf('\n  };', src.indexOf('var D = {')));
  for (const m of body.matchAll(/'((?:[^'\\]|\\.)+)':\s*'/g)) {
    if (seen[m[1]]) dup.push(m[1]);
    seen[m[1]] = 1;
  }
  ok(!dup.length, 'no duplicate dictionary keys ' + dup.join(' | '));
}

/* 1. references (sunrise/sunset ±3 min, qibla ±0.5°) */
[
  ['London', 51.5074, -0.1278, 'Europe/London', '2026-11-01', '06:56', '16:33', 118.99],
  ['New York', 40.7128, -74.006, 'America/New_York', '2026-11-01', '06:26', '16:53', 58.48],
  ['Makkah', 21.4225, 39.8262, 'Asia/Riyadh', '2026-11-01', '06:24', '17:46', null]
].forEach(([n, la, lo, tz, k, sr, ss, q]) => {
  const t = P.day(k, { lat: la, lng: lo, method: 'mwl' });
  ok(Math.abs(mins(hm(t.sunrise, tz)) - mins(sr)) <= 3, n + ' sunrise ' + hm(t.sunrise, tz) + ' vs ' + sr);
  ok(Math.abs(mins(hm(t.maghrib, tz)) - mins(ss)) <= 3, n + ' sunset ' + hm(t.maghrib, tz) + ' vs ' + ss);
  if (q) ok(Math.abs(P.qibla(la, lo) - q) < 0.5, n + ' qibla ' + P.qibla(la, lo).toFixed(2));
});
/* ordering & finiteness for every city, summer and winter, every method */
const methods = Object.keys(P.METHODS);
D &&
  globalThis.CITIES.forEach((c, i) =>
    ['2026-06-21', '2026-12-21'].forEach((k) => {
      const m = methods[i % methods.length],
        t = P.day(k, { lat: c.lat, lng: c.lng, method: m, highLat: 'angle' });
      const seq = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha, t.nextFajr];
      ok(seq.every(isFinite) && seq.every((v, j) => !j || v > seq[j - 1]), 'order ' + c.name + ' ' + k + ' ' + m);
    })
  );

/* 2. JS ↔ Java parity */
const cases = [];
globalThis.CITIES.filter((c, i) => i % 9 === 0).forEach((c, i) =>
  ['2026-03-20', '2026-06-21', '2026-11-01', '2026-12-21'].forEach((k) => {
    cases.push({
      lat: c.lat,
      lng: c.lng,
      method: methods[i % methods.length],
      asr: i % 2 ? 'hanafi' : 'std',
      highLat: ['angle', 'mid', 'seventh'][i % 3],
      key: k
    });
  })
);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'adhkar-parity-'));
try {
  const src = [
    path.join(ROOT, 'android/src/com/adhkar/app/PrayerCalc.java'),
    path.join(ROOT, 'android/src/com/adhkar/app/PrayerPair.java'),
    path.join(__dirname, 'PrayerPairTest.java'),
    path.join(__dirname, 'ParityTest.java')
  ];
  cp.execFileSync('javac', ['-nowarn', '-encoding', 'UTF-8', '-d', tmp].concat(src), { stdio: 'pipe' });
  cp.execFileSync('java', ['-cp', tmp, 'com.adhkar.app.PrayerPairTest'], { stdio: 'pipe' });
  const input = cases
    .map((c) => [c.lat, c.lng, c.method, c.asr, c.highLat].concat(c.key.split('-').map(Number)).join('\t'))
    .join('\n');
  const out = cp
    .execFileSync('java', ['-cp', tmp, 'com.adhkar.app.ParityTest'], { input, encoding: 'utf8' })
    .trim()
    .split(/\r?\n/);
  let worst = 0;
  cases.forEach((c, i) => {
    const js = P.day(c.key, c),
      jv = out[i].split('\t').map(Number);
    ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha', 'lastThird'].forEach((k, j) => {
      const d = Math.abs(js[k] - jv[j]) / 60000;
      worst = Math.max(worst, d);
      ok(d <= 1, 'parity ' + k + ' ' + JSON.stringify(c) + ' Δ' + d + 'min');
    });
  });
  console.log('parity cases', cases.length, 'worst Δ', worst, 'min');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

/* 3. content integrity */
const seen = new Set();
D.collections.forEach((c) =>
  c.items.forEach((e) => {
    const it = D.items[e.u];
    ok(!!it, 'item ' + e.u);
    ok(it && it.ar && it.ar.length > 1, 'arabic ' + e.u);
  })
);
Object.keys(D.items).forEach((k) => {
  ok(!seen.has(k), 'dup ' + k);
  seen.add(k);
});
D.tasbih.forEach((t) => ok(t.ar && t.tr, 'phrase ' + t.id));

/* 4. app logic: seasonal content never leaks outside its season */
global.localStorage = {
  getItem() {
    return null;
  },
  setItem() {}
};
global.document = {
  addEventListener() {},
  querySelector() {
    return null;
  }
};
// navigator already exists in Node 24
require(path.join(ROOT, 'web/js/core.js'));
const A = globalThis.A;
for (let i = 0; i < 400; i++) {
  const k = A.shift('2026-11-01', i),
    x = A.dailyDhikr(k),
    ram = A.hijri(k).m === 9;
  ok(!!x, 'dhikr of the day exists ' + k);
  ok(x.c.id !== 'ramadan' || ram, 'Ramadan duʿāʾ outside Ramadan on ' + k);
  ok(
    ['quick', 'salah', 'morning', 'ramadan'].indexOf(x.c.id) >= 0,
    'time-bound collection in dhikr of the day: ' + x.c.id
  );
}

/* 4b. after Maghrib the next Islamic day leads: the eve of Ramaḍān, the odd nights, ʿĪd eve */
let eves = 0;
for (let i = 0; i < 400; i++) {
  const k = A.shift('2026-11-01', i),
    hn = A.hijri(A.shift(k, 1)),
    ev = A.occasion(k, true),
    day = A.occasion(k, false);
  if (hn.m === 9 && hn.d === 1) {
    eves++;
    ok(ev[0] && ev[0].t === 'Ramaḍān begins tonight', 'Ramaḍān eve note on ' + k);
    ok(!day.some((o) => /tonight/.test(o.t)), 'no eve note in daytime ' + k);
  }
  if (hn.m === 9 && hn.d === 27) {
    eves++;
    ok(ev[0] && ev[0].t === 'Tonight is night 27', 'night 27 note on ' + k);
  }
  if (hn.m === 10 && hn.d === 1) {
    eves++;
    ok(ev[0] && ev[0].t === 'ʿĪd is tomorrow', 'ʿĪd eve note on ' + k);
  }
}
ok(eves === 3, 'eve fixtures found: ' + eves);

/* 5. wording guard: phrases the app must never show (Salafī consistency) and no em dashes in displayed text */
const BANNED = [
  [/Ramad(a|ā|ha)n Kar(ee|ī|i)m/i, 'Ramaḍān Kareem (use Ramaḍān Mubārak)'],
  [/Jumu.?ah Mub(a|ā)rak/i, 'weekly Jumuʿah Mubārak'],
  [/(Islamic|Hijri) New Year/i, 'Islamic New Year occasion'],
  [/\b(jingle|chime|bell sound|ringtone)\b/i, 'musical sound wording'],
  [/\b(tehran|jafari)\b/i, 'Shia calculation method']
];
const shown = fs
  .readdirSync(path.join(ROOT, 'web/js'))
  .filter((f) => f !== 'cities.js' && f !== 'quran-en.js') /* generated: verbatim sources keep their own punctuation */
  .map((f) => [f, fs.readFileSync(path.join(ROOT, 'web/js', f), 'utf8')]);
shown.forEach(([f, src]) => {
  const text = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  BANNED.forEach(([re, why]) => ok(!re.test(text), 'banned wording in ' + f + ': ' + why));
  ok(!/['"`][^'"`\n]*—[^'"`\n]*['"`]/.test(text), 'em dash in displayed text in ' + f);
});

/* the page is packed by reading its own lines: one plain tag to a line, or the app ships without its dress */
{
  const page = fs.readFileSync(path.join(ROOT, 'web/index.html'), 'utf8').replace(/\r/g, ''),
    count = (re) => (page.match(re) || []).length;
  ok(
    count(/<script /g) === count(/^<script src="[^"]+"><\/script>$/gm) &&
      count(/rel="stylesheet"/g) === count(/^<link rel="stylesheet" href="[^"]+">$/gm),
    'index.html is written as tools/bundle.py reads it'
  );
}

/* The muṣḥaf: what the app draws is, glyph for glyph and line for line, what the King Fahd Complex set on its 604 pages
   (tools/src/mushaf). tools/check_mushaf.py proves the same against a second printed copy. */
{
  const w = {};
  ['quran-index.js', 'quran-data.js', 'quran-en.js'].forEach((f) =>
    new Function('window', fs.readFileSync(path.join(ROOT, 'web/js', f), 'utf8'))(w)
  );
  const Q = w.QURAN,
    src = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/src/mushaf', f), 'utf8')),
    pages = src('pages.json'),
    sums = src('fonts.json'),
    chapters = src('chapters.json'),
    crypto = require('crypto');
  ok(Q.s.length === 114 && Q.l.length === 604 && Q.p.length === 604, 'the muṣḥaf has its 114 sūrahs and 604 pages');
  ok(Q.j.length === 30 && Q.r.length === 240 && Q.b.length === 15, 'thirty juzʾ, 240 quarters and fifteen sajdahs');
  ok(
    Q.s.reduce((n, s) => n + s[3], 0) === 6236 && chapters.every((c, i) => c.verses_count === Q.s[i][3]),
    'the sūrahs hold 6236 verses, as the source counts them'
  );
  /* two words the source's map puts a line away from where they are printed; read on the page itself */
  const moved = { '443 36:52 11': 13, '177 8:6 10': 12 } /* page, verse, which of its words */,
    /* and the sajdah's sign that opens the line after its last word */
    sign = '454 38:24',
    wrong = [];
  let next = [1, 1],
    marks = 0,
    sajdahs = 0,
    stars = 0;
  for (let p = 1; p <= 604; p++) {
    const order = Array.from(Q.x[p] || Q.o),
      drawn = [],
      rows = Q.l[p - 1].split('|');
    let at = 0;
    if (rows.length !== 15) wrong.push(p + ': ' + rows.length + ' lines');
    rows.forEach((row, i) => {
      if (row[0] === '^') return;
      const code = row.replace(/^[^:]*:/, '').split(';')[0];
      if (!/^[\dE*S]*$/.test(code)) wrong.push(p + ':' + (i + 1) + ' is not a line');
      for (const k of code) {
        const n = /\d/.test(k) ? +k : 1;
        for (let g = 0; g < n; g++) drawn.push([order[at++], i + 1, k]);
        if (k === 'E') marks++;
        if (k === 'S') sajdahs++;
        if (k === '*') stars++;
      }
    });
    const given = [];
    pages[p].forEach((v, i) => {
      if (i === 0 && v.k !== Q.p[p - 1].join(':')) wrong.push(p + ' does not open with ' + v.k);
      if (v.k !== next.join(':')) wrong.push(p + ': ' + v.k + ' comes where ' + next.join(':') + ' should');
      next = next[1] < Q.s[next[0] - 1][3] ? [next[0], next[1] + 1] : [next[0] + 1, 1];
      v.w.forEach(([l, g, end], n) => {
        const line = moved[p + ' ' + v.k + ' ' + (n + 1)] || l;
        for (const c of g.replace(/ /g, '')) given.push([c, line, end, v.k]);
      });
    });
    if (drawn.length !== given.length) wrong.push(p + ': ' + drawn.length + ' glyphs of ' + given.length);
    else
      drawn.forEach((d, i) => {
        const g = given[i];
        if (d[0] !== g[0] || !!g[2] !== (d[2] === 'E')) wrong.push(p + ': glyph ' + i + ' of ' + g[3]);
        if (d[1] !== g[1] && !(d[2] === 'S' && p + ' ' + g[3] === sign))
          wrong.push(p + ': a word of ' + g[3] + ' is on line ' + d[1] + ', not ' + g[1]);
      });
  }
  ok(
    !wrong.length,
    'every page has every word of the source, in its order and on its line ' + wrong.slice(0, 4).join('; ')
  );
  ok(next.join() === '115,1' && marks === 6236, 'every verse comes once, in its place, and closes with one medallion');
  ok(sajdahs === 15, 'the sign of each sajdah stands where it is printed');
  ok(stars > 180 && stars <= 240, 'the star of each quarter stands where one is printed');
  ok(
    Q.k.every((p) => {
      const h = crypto
        .createHash('sha256')
        .update(fs.readFileSync(path.join(ROOT, 'web/quran/p' + p + '.woff2')))
        .digest('hex');
      return h === sums[p][1];
    }),
    'the letters kept in the app are the Complex’s own files, unaltered'
  );
  ok(
    Q.z.every((z, i) => z === sums[i + 1][0]) &&
      Q.h ===
        Object.keys(sums)
          .sort((a, b) => a - b)
          .map((p) => sums[p][1].slice(0, 16))
          .join(''),
    'every page that is fetched later is checked against its own size and sum'
  );
  ok(
    w.QURAN_EN.length === 114 &&
      w.QURAN_EN.every((s, i) => s.length === Q.s[i][3] && s.every((t) => t && !/[<>]/.test(t))),
    'every verse has its translation, clean of markup'
  );
}

/* every note beside a dhikr can be read in Arabic */
{
  const dict = fs.readFileSync(path.join(ROOT, 'web/js/i18n.js'), 'utf8').replace(/\\'/g, "'");
  for (const [id, it] of Object.entries(D.items))
    if (it.note) ok(dict.includes("'" + it.note + "':"), 'the note has its Arabic: ' + id);
}

/* Google Play updates its own copies: the class it is built with asks Play on the phone and reaches no address */
{
  const src = fs.readFileSync(path.join(ROOT, 'android/play/com/adhkar/app/Updater.java'), 'utf8');
  ok(
    !/https?:|java\.net|github/i.test(src) &&
      /"store" : "play"/.test(src) &&
      /getAppUpdateInfo/.test(src) &&
      !/PackageInstaller/.test(src),
    'the Play updater asks only Google Play for a version'
  );
}

/* the Windows app plays recitations and the takbīr in the page, from in-memory copies of its own files */
{
  const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'web', 'index.html'), 'utf8');
  const m = /media-src ([^;]+)/.exec(html);
  ok(
    !!m && /'self'/.test(m[1]) && /blob:/.test(m[1]),
    "the page's policy lets the desktop play audio (media-src 'self' blob:)"
  );
}

/* every land on Today has its own masjid, ground and trees in every light, and together they keep the app small */
{
  const fs = require('fs'),
    path = require('path'),
    dir = path.join(__dirname, '..', 'web/img/today'),
    src = fs.readFileSync(path.join(__dirname, '..', 'web/js/land.js'), 'utf8'),
    lands = [
      ...src.slice(src.indexOf('var LANDS'), src.indexOf('var OF')).matchAll(/^ {4}(\w+|''): \['[^']+', '(\w*)'/gm)
    ],
    lights = ['blue', 'night', 'noon', 'rise', 'set', 'snow', 'snown', 'wet', 'wetn'],
    has = (f) => fs.existsSync(path.join(dir, f + '.webp'));
  ok(lands.length === 15, 'fifteen masjids to choose from');
  for (const [, id, grove] of lands) {
    const k = id === "''" ? '' : id,
      at = k ? k + '/' : '';
    ok(has('lands/' + (k || 'classic')), (k || 'classic') + ' has its picture in the list');
    ok(
      lights.every((l) => has(at + 'masjid-' + l) && has(at + 'sand-' + l)) &&
        has(at + 'sand-mirror') &&
        has(at + 'sand-mirrorn') &&
        ['night', 'rise', 'noon'].every((l) => has(at + 'masjid-' + l + '-xl')),
      (k || 'classic') + ' has its masjid and ground in every light'
    );
    if (grove)
      ok(
        /* the Sahel's trees are the date palms, standing in their own way */
        lights.every((l) => has((grove === 'sahel' ? 'palms' : grove) + '-' + l)),
        (k || 'classic') + ' has its trees in every light'
      );
  }
  const homes = [...src.slice(src.indexOf('var OF'), src.indexOf('var home')).matchAll(/\b[A-Z]{2}\b/g)]
    .map((m) => m[0])
    .filter((c) => c !== 'OF');
  ok(new Set(homes).size === homes.length && homes.length > 180, 'each country belongs to one land');
  const size = (d) =>
    fs.readdirSync(d, { withFileTypes: true }).reduce((n, f) => {
      const p = path.join(d, f.name);
      /* the large ones are for a card that is saved, and are never shown on the page */
      return n + (f.isDirectory() ? size(p) : /-xl\.webp$/.test(f.name) ? 0 : fs.statSync(p).size);
    }, 0);
  ok(size(dir) < 16.2e6, 'the pictures of Today stay under 16.2 MB: ' + (size(dir) / 1e6).toFixed(1));
}

/* what she is offered in her days off is worded as the answer itself is, in both languages */
{
  const ui = fs.readFileSync(path.join(__dirname, '../web/js/ui.js'), 'utf8'),
    at = ui.indexOf('var ASKS = {'),
    asks = new Function(ui.slice(at, ui.indexOf('};', at) + 2) + 'return ASKS;')(),
    box = { console };
  box.window = box;
  box.A = {};
  require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../web/js/answers.js'), 'utf8'), box);
  const items = box.ANSWERS.items;
  ok(Object.keys(asks).length >= 11, 'the questions of her days off are there');
  for (const [id, v] of Object.entries(asks)) {
    const it = items.find((x) => x.id === id);
    ok(it && it.q[0] === v[0] && it.q[1] === v[1], id + ' is offered in the answer’s own words');
  }
}
/* the site an answer is taken from is cited under it, once; the sentences speak for themselves */
{
  const box = { console };
  box.window = box;
  box.A = {};
  require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../web/js/answers.js'), 'utf8'), box);
  const said = (x) => JSON.stringify([x.w, x.m, x.d, x.e, x.r]);
  for (const x of box.ANSWERS.items.concat(box.ANSWERS.rules))
    ok(!/IslamQA|الإسلام سؤال وجواب/.test(said(x)), x.id + ' names its site only among its sources');
}
/* every wallpaper is there for a phone, a tablet and a desktop, with the smaller one that is shown in the list */
{
  const js = fs.readFileSync(path.join(__dirname, '../web/js/v-wall.js'), 'utf8'),
    dir = path.join(__dirname, '../web/img/wall'),
    names = [
      ...js.slice(js.indexOf('ALL = ['), js.indexOf('FORMS = {')).matchAll(/^\s*\['([a-z]+)', '[^']+', '[^']+'/gm)
    ].map((m) => m[1]);
  ok(names.length === 15, 'fifteen wallpapers: ' + names.length);
  for (const n of names)
    for (const f of ['phone', 'tablet', 'desk'])
      ok(
        fs.existsSync(path.join(dir, n + '-' + f + '.webp')) &&
          fs.existsSync(path.join(dir, 'view', n + '-' + f + '.webp')),
        n + ' for a ' + f
      );
  /* and where a masjid stands in one, all that another needs to take its place */
  const lands = Object.keys(
      Object.fromEntries(
        [
          ...fs
            .readFileSync(path.join(__dirname, '../web/js/land.js'), 'utf8')
            .split('var LANDS = {')[1]
            .split('};')[0]
            .matchAll(/^\s*(''|[a-z]+): \[/gm)
        ].map((m) => [m[1].replace(/'/g, ''), 1])
      )
    ),
    scenes = [...js.slice(js.indexOf('SCENES = {'), js.indexOf('STAND = {')).matchAll(/^\s*([a-z]+): \{/gm)].map(
      (m) => m[1]
    );
  ok(lands.length === 15 && scenes.length === 10, lands.length + ' masjids for ' + scenes.length + ' wallpapers');
  for (const s of scenes)
    for (const f of ['phone', 'tablet', 'desk'])
      ok(
        fs.existsSync(path.join(dir, 'bare', s + '-' + f + '.webp')) && js.includes("'" + s + '-' + f + "': ["),
        s + ' for a ' + f + ' can take another masjid'
      );
  for (const l of lands) {
    const at = path.join(__dirname, '../web/img/today', l);
    ok(
      ['lamp', 'snow'].every((d) => fs.existsSync(path.join(dir, d, (l || 'classic') + '.webp'))) &&
        ['rise', 'night'].every((d) => fs.existsSync(path.join(at, 'masjid-' + d + '-xl.webp'))),
      (l || 'classic') + ' can stand in a wallpaper'
    );
  }
}

/* a registered property has one meaning everywhere: a second use of its name in another file is silently lost (the gold
   arrow of every sideways row was, once) */
{
  const web = path.join(__dirname, '../web'),
    files = fs
      .readdirSync(web)
      .filter((f) => f.endsWith('.css'))
      .concat(fs.readdirSync(path.join(web, 'js')).map((f) => 'js/' + f))
      .filter((f) => /\.(css|js)$/.test(f)),
    text = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(web, f), 'utf8')]));
  for (const f of files)
    for (const m of text[f].matchAll(/@property (--[\w-]+)/g)) {
      /* the same kind of value in each place: a length, a colour */
      if (m[1] === '--y' || m[1] === '--dirt') continue;
      const also = files.filter((g) => g !== f && new RegExp(m[1] + '(?![\\w-])').test(text[g]));
      ok(!also.length, m[1] + ' of ' + f + ' is used for something else in ' + also);
    }
}

/* the shares of an estate: the engine's own twenty thousand cases (tools/mirath_second.py reckons them a second way), and
   every verse and hadith it may cite is one the app holds */
{
  const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'mirath-test.js')], {
    encoding: 'utf8'
  });
  ok(r.status === 0, 'inheritance: ' + String(r.stdout).slice(-300));
  const held = fs.readFileSync(path.join(__dirname, '../web/js/hadith.js'), 'utf8'),
    js = fs.readFileSync(path.join(__dirname, '../web/js/mirath.js'), 'utf8');
  const cited = new Set([...js.matchAll(/'(Q|H):([a-z0-9:]+)'/g)].map((m) => (m[1] === 'Q' ? 'quran:' : '') + m[2]));
  ok(cited.size > 4, 'inheritance names its sources');
  for (const k of cited) ok(held.includes('"' + k + '"') || held.includes("'" + k + "'"), 'held: ' + k);
}

/* ---------- the opening pages, verse by verse ---------- */
{
  const d = (f) => / d="([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, 'web/img', f), 'utf8'))[1].match(/M[^M]+/g);
  for (const [p, from, to] of [
    [1, 1, 7],
    [2, 0, 5]
  ]) {
    const whole = d('quran-' + p + '.svg'),
      left = new Map();
    for (const q of whole) left.set(q, (left.get(q) || 0) + 1);
    let n = 0,
      mine = true;
    for (let a = from; a <= to; a++)
      for (const q of d('quran-' + p + '-' + a + '.svg')) {
        n++;
        if (!left.get(q)) mine = false;
        else left.set(q, left.get(q) - 1);
      }
    ok(
      mine && n > 300 && whole.length - n < 70,
      'page ' + p + ': each verse is the page\u2019s own outlines, none twice'
    );
  }
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
