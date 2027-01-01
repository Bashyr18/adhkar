/* Religious Content Register, Audio Trim Integrity & 20-City 4-Season Global Prayer Audit.
   Run: node tools/audit-religion.js */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.window = global;
global.A = {
  esc: (s) => String(s),
  ic: () => '',
  acts: {},
  T: (s) => s,
  ar: () => false,
  addAr: () => {}
};

require('../web/js/prayer.js');
require('../web/js/data.js');
require('../web/js/hadith.js');

const P = global.Prayer;
const DATA = global.DATA;
const HADITH = global.HADITH;

let passed = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  passed++;
}

/* Check the accessible Arabic against the original text_uthmani records.
   Keep a visible review queue for explanations without a direct reference. */
require('../web/js/quran-text.js');
const pages = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/mushaf/pages.json'), 'utf8'));
const source = Object.values(pages).flat();
check(source.length === 6236 && Object.keys(global.QURAN_TEXT).length === source.length, 'Accessible verse count');
for (const v of source) check(global.QURAN_TEXT[v.k] === v.t, 'Accessible Arabic source ' + v.k);
const quizFile = fs.readFileSync(path.join(__dirname, '../web/js/quiz.js'), 'utf8');
const questions = require('node:vm').runInNewContext(
  quizFile.slice(quizFile.indexOf('var UTH ='), quizFile.indexOf('var BY =')) + 'Q'
);
check(questions.length > 0, 'Quiz table available');
const review = [];
for (const q of questions) {
  if (q[5]) check(!!HADITH[q[5]], 'Quiz hadith ' + q[0]);
  else if (!q[6]) review.push(q[0]);
  if (q[6])
    check(q[6].length >= 3 && /^https:\/\/islamqa\.info\//.test(q[6][2]), 'Quiz scholar named, with the page: ' + q[0]);
}
console.log(
  'Quiz explanations for direct source review (' + review.length + ' of ' + questions.length + '): ' + review.join(', ')
);
/* ---------- 0. Fiqh answers ---------- */
/* Each answer, in both languages, with the page it was read on; each narration and principle it names is in the app; where
   scholars differ, at least two sides with their holders. (tools/check_answers.py reads the pages themselves.) */
require('../web/js/answers.js');
const ANSWERS = global.window.ANSWERS || global.ANSWERS;
const AR = /[\u0600-\u06FF]/,
  HOSTS =
    /^https:\/\/([a-z]+\.)?(islamqa\.info|binbaz\.org\.sa|binothaimeen\.net|alifta\.gov\.sa|iifa-aifi\.org|islamweb\.net|dorar\.net|shamela\.ws)\//;
const both = (p) => Array.isArray(p) && p[0].trim() && AR.test(p[1]) && !AR.test(p[0]);
const ids = new Set(),
  ruleIds = new Set(ANSWERS.rules.map((r) => r.id));
for (const x of ANSWERS.items.concat(ANSWERS.rules)) {
  check(!ids.has(x.id), 'One answer to an id: ' + x.id);
  ids.add(x.id);
  check(both(x.q || x.n) && both(x.w), 'Answer in both languages: ' + x.id);
  check(x.s.length > 0, 'Answer has a source: ' + x.id);
  for (const s of x.s) {
    check(both(s[0]) && (!s[1] || both(s[1])), 'Scholar named in both languages: ' + x.id);
    for (const u of [s[2], s[3]])
      check(!u || typeof u === 'number' || HOSTS.test(u), 'Answer source from a known site: ' + x.id + ' ' + u);
    check(s[2] || s[3], 'Answer source opens: ' + x.id);
  }
  for (const k of x.h || []) check(!!HADITH[k], 'Narration in the app: ' + x.id + ' ' + k);
  for (const p of x.p || []) check(ruleIds.has(p), 'Principle in the app: ' + x.id + ' ' + p);
  if (x.a === 'differ') check(x.d && x.d.length > 1, 'Both sides named: ' + x.id);
  for (const d of x.d || []) check(both(d[0]) && both(d[1]), 'A view and its holder: ' + x.id);
}
/* ---------- 1. Complete Religious Content Register ---------- */
const itemIds = Object.keys(DATA.items);
check(itemIds.length >= 90, 'Expected >= 90 religious content entries');

let audioClips = 0,
  trimmedClips = 0,
  quranItems = 0,
  hadithItems = 0;

/* the pages where al-Albānī's grade was read for what the two sites above do not hold */
const GRADED = /^https:\/\/(en\.tohed\.com\/hadith|kalemtayeb\.com\/azkar)\//;
for (const id of itemIds) {
  const it = DATA.items[id];
  check(typeof id === 'string' && /^[a-z0-9_:-]+$/i.test(id), 'Valid permanent ID: ' + id);
  check(typeof it.ar === 'string' && /[\u0600-\u06FF]/.test(it.ar), 'Arabic text present: ' + id);
  check(typeof it.en === 'string' && it.en.trim().length > 3, 'English translation present: ' + id);
  check(typeof it.title === 'string' && it.title.trim().length > 1, 'Title present: ' + id);
  check(Array.isArray(it.refs) && it.refs.length > 0, 'At least one source citation: ' + id);
  for (const r of it.refs) {
    check(typeof r.l === 'string' && r.l.trim().length > 2, 'Citation label valid: ' + id);
    if (r.u) {
      check(
        /^https:\/\/(quran\.com|sunnah\.com)\//.test(r.u) || GRADED.test(r.u),
        'Citation URL from trusted primary host: ' + id + ' -> ' + r.u
      );
    }
  }
  if (it.count != null) {
    check(Number.isInteger(it.count) && it.count >= 1 && it.count <= 1000, 'Valid repetition count: ' + id);
  }
  if (it.quran) quranItems++;
  else hadithItems++;

  if (it.au) {
    audioClips++;
    if (it.au.q) {
      check(Array.isArray(it.au.q) && it.au.q.length > 0, 'Non-empty Quran audio tuple list: ' + id);
      for (const pair of it.au.q) {
        check(
          Array.isArray(pair) && pair.length === 2 && pair[0] >= 1 && pair[0] <= 114 && pair[1] >= 1 && pair[1] <= 286,
          'Valid Quran audio [surah, ayah]: ' + id
        );
      }
    }
    if (it.au.t) {
      trimmedClips++;
      check(
        Array.isArray(it.au.t) &&
          it.au.t.length === 2 &&
          Number.isFinite(it.au.t[0]) &&
          Number.isFinite(it.au.t[1]) &&
          it.au.t[0] >= 0 &&
          (it.au.t[1] === 0 || it.au.t[1] > it.au.t[0]),
        'Valid audio trim window [start, end]: ' + id
      );
    }
  }
  if (it.rd != null) {
    check(typeof it.rd === 'number' && it.rd > 0 && it.rd < 600, 'Reasonable recitation duration: ' + id);
  }
}

/* Every dhikr rests on the Qurʾān, al-Bukhārī, Muslim, or a narration graded ṣaḥīḥ or ḥasan by al-Albānī. The grades are kept
   offline by tools/fetch_grades.py: run it again when an item or a reference is added. */
const GRADES = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/hadith/item-grades.json'), 'utf8'));
const HISN = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/hisn-en.json'), 'utf8'));
/* Ḥiṣn's note names the book and not the verdict: where the verdict was read */
const READ = {
  'morning:fitrah':
    'ṣaḥīḥ, al-Albānī: Ṣaḥīḥ al-Jāmiʿ 4674 (en.tohed.com), aṣ-Ṣaḥīḥah 2989 (kalemtayeb.com/azkar/item/161)',
  'evening:fitrah': 'the same narration: when he entered the morning and when he entered the evening',
  rabban: 'ḥasan li-ghayrih, al-Albānī: Ṣaḥīḥ at-Targhīb 657; established in aṣ-Ṣaḥīḥah 6/421 (en.tohed.com)',
  sub100: 'ḥasan, al-Albānī: Ṣaḥīḥ at-Targhīb 658 (en.tohed.com, kalemtayeb.com/azkar/item/157)',
  hamd100: 'the same narration',
  akbar100: 'the same narration',
  'd-wudu-kaffarah': 'ṣaḥīḥ, al-Albānī: Ṣaḥīḥ at-Targhīb 225, aṣ-Ṣaḥīḥah 2333 (islamqa.info/ar/45730)'
};
for (const id of itemIds) {
  const at = DATA.items[id].refs.map((r) => String(r.u || '').split('.com/')[1] || '');
  if (at.some((u) => /^(bukhari|muslim):/.test(u)) || DATA.items[id].refs.some((r) => /quran\.com/.test(r.u || '')))
    continue;
  const row = GRADES[id];
  check(!!row, 'Grades on file (run tools/fetch_grades.py): ' + id);
  for (const u of at)
    if (/^(abudawud|tirmidhi|nasai|ibnmajah):\d/.test(u)) check(!!row[u], 'Grade on file for ' + id + ' -> ' + u);
  const own = Object.values(row).map((x) => x.grades['Al-Albani'] || '');
  if (own.length) {
    const sound = own.every((g) => /sahih|hasan/i.test(g) && !/daif|da.if|very weak|mawdu|munkar/i.test(g));
    check(sound, 'Sound narration behind ' + id + ': ' + own.join(', '));
  } else {
    /* no numbered narration: Ḥiṣn al-Muslim's own note names who found it sound */
    const n = (at.find((u) => /^hisn:/.test(u)) || '').slice(5);
    const note = (HISN[n] || {}).note || '';
    check(
      !!READ[id] || (/sahih|authentic|sound|good/i.test(note) && !/weak|da.if/i.test(note)),
      'Named grading behind ' + id
    );
  }
}

/* Decided by the owner on 25 December 2026 */
check(!DATA.items['s-tahlil10'], 'Tawḥīd ten times after ṣalāh (weak) stays out');
check(
  !DATA.items.raditu && !/"raditu"/.test(JSON.stringify(DATA)),
  'Raḍītu billāhi Rabban (Abū Dāwūd 5072, weak) stays out'
);
/* Added at the owner's wish on 1 January 2027: once in the morning, and only there */
check(
  DATA.items.rabban.count === 1 &&
    !DATA.collections.some((c) => c.id !== 'morning' && c.items.some((x) => (x.u || x) === 'rabban')),
  'Raḍītu billāhi Rabban is said once, in the morning (Ṣaḥīḥ at-Targhīb 657)'
);
for (const id of ['morning', 'evening'])
  for (const x of DATA.collections.find((c) => c.id === id).items) {
    const it = DATA.items[x.u || x];
    check(!!it.au || (x.u || x) === 'morning:adad', 'A recording of these very words: ' + id + '/' + (x.u || x));
    if (it.au && it.au.own)
      check(
        fs.existsSync(path.join(__dirname, '../web/audio', it.au.own)),
        'The recording is in the app: ' + it.au.own
      );
  }
check(DATA.items['z-qini'].count === 1, 'Qinī ʿadhābak is said once: "three times" is not sound');
check(
  DATA.items['d-in'].ar === DATA.items['d-wudu-pre'].ar && /muslim:2018/.test(JSON.stringify(DATA.items['d-in'].refs)),
  'Entering home is the bismillāh of Muslim 2018'
);
check(!fs.existsSync(path.join(__dirname, '../web/audio/d-in.mp3')), 'No generated voice for entering home');

/* Collection integrity */
for (const col of DATA.collections) {
  check(Array.isArray(col.items) && col.items.length > 0, 'Collection has items: ' + col.id);
  for (const ref of col.items) {
    const uid = typeof ref === 'string' ? ref : ref.u;
    check(
      Object.prototype.hasOwnProperty.call(DATA.items, uid),
      'Collection item exists in register: ' + col.id + '/' + uid
    );
  }
}

/* Hadith grading register integrity */
const hadithKeys = Object.keys(HADITH);
check(hadithKeys.length >= 20, 'Hadith register populated');
for (const hk of hadithKeys) {
  const h = HADITH[hk];
  check(typeof h.ar === 'string' && /[\u0600-\u06FF]/.test(h.ar), 'Hadith Arabic text: ' + hk);
  check(typeof h.en === 'string' && h.en.trim().length > 5, 'Hadith English text: ' + hk);
}

/* Seasonal Sunnah / bid'ah guidance register check (days.js) */
const daysSrc = fs.readFileSync(path.join(__dirname, '..', 'web', 'js', 'days.js'), 'utf8');
const dayIds = ['newyear', 'ashura', 'safar', 'mawlid', 'rajab', 'isra', 'nisf', 'doubt'];
for (const did of dayIds) {
  const re = new RegExp(
    '\\b' + did + ':\\s*\\{[\\s\\S]*?was:\\s*\\[[\\s\\S]*?added:\\s*\\[[\\s\\S]*?todo:\\s*\\[[\\s\\S]*?refs:\\s*\\['
  );
  check(re.test(daysSrc), 'Seasonal guidance entry has was/added/todo/refs: ' + did);
}

/* ---------- 2. 20-City 4-Season + Ramadan + DST Global Prayer Timetable Check ---------- */
const CITIES_20 = [
  { name: 'Lagos', cc: 'NG', lat: 6.5244, lng: 3.3792, tz: 'Africa/Lagos', qMin: 55, qMax: 72 },
  { name: 'Abuja', cc: 'NG', lat: 9.0765, lng: 7.3986, tz: 'Africa/Lagos', qMin: 60, qMax: 75 },
  { name: 'Makkah', cc: 'SA', lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh' },
  { name: 'Madinah', cc: 'SA', lat: 24.4672, lng: 39.6111, tz: 'Asia/Riyadh', qMin: 170, qMax: 185 },
  { name: 'Istanbul', cc: 'TR', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul', qMin: 145, qMax: 160 },
  { name: 'Cairo', cc: 'EG', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo', qMin: 130, qMax: 142 },
  { name: 'Dubai', cc: 'AE', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai', qMin: 250, qMax: 265 },
  { name: 'London', cc: 'GB', lat: 51.5074, lng: -0.1278, tz: 'Europe/London', qMin: 112, qMax: 124 },
  { name: 'Manchester', cc: 'GB', lat: 53.4808, lng: -2.2426, tz: 'Europe/London', qMin: 112, qMax: 125 },
  { name: 'Oslo', cc: 'NO', lat: 59.9139, lng: 10.7522, tz: 'Europe/Oslo', qMin: 132, qMax: 145 },
  { name: 'Stockholm', cc: 'SE', lat: 59.3293, lng: 18.0686, tz: 'Europe/Stockholm', qMin: 142, qMax: 155 },
  { name: 'New York', cc: 'US', lat: 40.7128, lng: -74.006, tz: 'America/New_York', qMin: 52, qMax: 65 },
  { name: 'Toronto', cc: 'CA', lat: 43.6532, lng: -79.3832, tz: 'America/Toronto', qMin: 48, qMax: 60 },
  { name: 'Karachi', cc: 'PK', lat: 24.8607, lng: 67.0011, tz: 'Asia/Karachi', qMin: 260, qMax: 274 },
  { name: 'Dhaka', cc: 'BD', lat: 23.8103, lng: 90.4125, tz: 'Asia/Dhaka', qMin: 272, qMax: 284 },
  { name: 'Jakarta', cc: 'ID', lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta', qMin: 290, qMax: 300 },
  { name: 'Kuala Lumpur', cc: 'MY', lat: 3.139, lng: 101.6869, tz: 'Asia/Kuala_Lumpur', qMin: 288, qMax: 298 },
  { name: 'Singapore', cc: 'SG', lat: 1.3521, lng: 103.8198, tz: 'Asia/Singapore', qMin: 288, qMax: 298 },
  { name: 'Sydney', cc: 'AU', lat: -33.8688, lng: 151.2093, tz: 'Australia/Sydney', qMin: 272, qMax: 284 },
  { name: 'Cape Town', cc: 'ZA', lat: -33.9249, lng: 18.4241, tz: 'Africa/Johannesburg', qMin: 18, qMax: 30 }
];

const HANAFI_CC = new Set(['PK', 'IN', 'BD', 'AF', 'AZ', 'UZ', 'TJ', 'KZ', 'KG', 'TM']);
const DATES = [
  { label: 'Ramadan', y: 2026, m: 3, d: 5, ramadan: true },
  { label: 'Spring-DST', y: 2026, m: 4, d: 15, ramadan: false },
  { label: 'Summer-HighLat', y: 2026, m: 6, d: 21, ramadan: false },
  { label: 'Autumn', y: 2026, m: 9, d: 22, ramadan: false },
  { label: 'Winter', y: 2026, m: 12, d: 21, ramadan: false }
];

for (const city of CITIES_20) {
  const method = P.methodFor(city.cc);
  const asr = HANAFI_CC.has(city.cc) ? 'hanafi' : 'std';
  if (city.cc === 'TR') {
    check(method === 'turkey' && asr === 'std', 'Turkiye uses Diyanet + standard Asr');
  }
  const q = P.qibla(city.lat, city.lng);
  check(Number.isFinite(q) && q >= 0 && q < 360, 'Valid Qibla bearing for ' + city.name);
  if (city.qMin != null) {
    check(q >= city.qMin && q <= city.qMax, city.name + ' Qibla bearing sanity (' + q.toFixed(1) + '°)');
  }

  for (const dt of DATES) {
    const opts = {
      lat: city.lat,
      lng: city.lng,
      tz: city.tz,
      method,
      asr,
      highLat: 'angle',
      ramadan: dt.ramadan
    };
    const res = P.compute(dt.y, dt.m, dt.d, opts);
    check(
      Number.isFinite(res.fajr) &&
        Number.isFinite(res.sunrise) &&
        Number.isFinite(res.dhuhr) &&
        Number.isFinite(res.asr) &&
        Number.isFinite(res.maghrib) &&
        Number.isFinite(res.isha),
      'All 6 prayer times finite: ' + city.name + ' ' + dt.label
    );
    check(
      res.fajr < res.sunrise &&
        res.sunrise < res.dhuhr &&
        res.dhuhr < res.asr &&
        res.asr < res.maghrib &&
        res.maghrib < res.isha,
      'Strict chronological ordering: ' + city.name + ' ' + dt.label
    );
    // Verify Hanafi Asr is always strictly later than Standard Asr
    const otherAsr = P.compute(dt.y, dt.m, dt.d, Object.assign({}, opts, { asr: 'hanafi' })).asr;
    const stdAsr = P.compute(dt.y, dt.m, dt.d, Object.assign({}, opts, { asr: 'std' })).asr;
    check(otherAsr > stdAsr, 'Hanafi Asr > Standard Asr: ' + city.name + ' ' + dt.label);

    // Verify Umm al-Qura Ramadan +120m vs non-Ramadan +90m
    if (method === 'makkah') {
      const gapMin = Math.round((res.isha - res.maghrib) / 60000);
      const want = dt.ramadan ? 120 : 90;
      check(gapMin === want, city.name + ' ' + dt.label + ' Umm al-Qura Isha offset ' + gapMin + 'm === ' + want + 'm');
    }
  }
}

console.log(
  `religion-audit: ${passed} checks passed (${ANSWERS.items.length} fiqh answers, ${ANSWERS.rules.length} principles; register: ${itemIds.length} items [${quranItems} Quran, ${hadithItems} hadith/dua, ${audioClips} audio, ${trimmedClips} trimmed], ${hadithKeys.length} graded hadiths, ${dayIds.length} seasonal guides, ${CITIES_20.length} cities x ${DATES.length} seasons)`
);
