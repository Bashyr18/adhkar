/* The watch's offline cities, written from the phone app's own lists and calculation defaults, so both always agree.
   node tools/watch-cities.js <out file>
   Line 1: time zones. Line 2: countries, cc|name|Arabic|method|ʿaṣr. Then one city a line, the best known first:
   name|Arabic|country|lat|lng|zone|other spelling (country and zone are places in the first two lines). */
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const web = path.join(__dirname, '..', 'web'),
  box = { window: {} };
box.globalThis = box.window;
vm.createContext(box);
for (const f of ['js/prayer.js', 'js/cities.js', 'cities-extra.js'])
  vm.runInContext(fs.readFileSync(path.join(web, f), 'utf8'), box);
const { CITIES, CityIndex, Prayer } = box.window;
const core = fs.readFileSync(path.join(web, 'js/core.js'), 'utf8'),
  hanafi = /opts\.asr = \[([^\]]+)\]\.indexOf\(loc\.cc\)/.exec(core)[1].match(/[A-Z]{2}/g),
  arabic = new Intl.DisplayNames(['ar'], { type: 'region' }),
  zones = [],
  lands = [],
  at = (list, v) => (list.indexOf(v) < 0 ? list.push(v) - 1 : list.indexOf(v)),
  clean = (s) =>
    String(s || '')
      .replace(/[|\t\n]/g, ' ')
      .trim(),
  num = (n) => String(Math.round(n * 1e4) / 1e4),
  row = (name, ar, cc, lat, lng, tz, alias) =>
    [clean(name), clean(ar), at(lands, cc), num(lat), num(lng), at(zones, tz), clean(alias)].join('|');
const rows = CITIES.map((c) => row(c.name, c.ar, c.cc, c.lat, c.lng, c.tz, '')).concat(
  CityIndex.rows.map((r) => row(r[0], r[5], r[1], r[2], r[3], r[4], r[6]))
);
const named = Object.assign({}, CityIndex.countries);
CITIES.forEach((c) => (named[c.cc] = c.country));
const head = lands.map((cc) =>
  [cc, clean(named[cc]), clean(arabic.of(cc)), Prayer.methodFor(cc), hanafi.includes(cc) ? 'hanafi' : 'std'].join('|')
);
const out = path.resolve(process.argv[2]);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, zones.join('\t') + '\n' + head.join('\t') + '\n' + rows.join('\n') + '\n');
console.log(`watch: ${rows.length} cities, ${lands.length} countries, ${Math.round(fs.statSync(out).size / 1024)} KB`);
