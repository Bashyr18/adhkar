/* Fiqh answers (web/js/v-answers.js) as a person uses them, in English and Arabic: each topic, each answer opened, the search
   in both languages with slips of the finger, what is not there, the way back, Sisters' fiqh, and the days others keep.
   node tools/answers-test.js */
'use strict';
const path = require('path'),
  fs = require('fs');
const smoke = fs.readFileSync(path.join(__dirname, 'smoke.js'), 'utf8');
const src = smoke.slice(smoke.indexOf('function boot('), smoke.indexOf('function visit('));
const { JSDOM, VirtualConsole } = require(path.join(__dirname, '.node/node_modules/jsdom'));
const boot = new Function('JSDOM', 'VirtualConsole', 'fs', 'path', 'WEB', src + '\nreturn boot;')(
  JSDOM,
  VirtualConsole,
  fs,
  path,
  path.join(__dirname, '..', 'web')
);
let pass = 0,
  fail = 0;
function ok(c, m) {
  if (c) pass++;
  else {
    fail++;
    console.log('FAIL ' + m);
  }
}
const { w, errors } = boot('2026-12-25T09:00:00Z'),
  A = w.A,
  doc = w.document,
  DB = w.ANSWERS;
Object.assign(A.S.profile, { onboarded: true, name: 'Test' });
A.S.loc = {
  name: 'London',
  country: 'United Kingdom',
  cc: 'GB',
  lat: 51.5,
  lng: -0.12,
  tz: 'Europe/London',
  src: 'city'
};
const TOPICS = ['wudu', 'ghusl', 'fast', 'prayer', 'sisters', 'festivals'];
function visit(h) {
  A.rev++;
  w.location.hash = h;
  A.render();
  return doc.getElementById('app').innerHTML;
}
const sheet = () => doc.querySelector('.sheet:not(.out)');
const clean = (h) => !/undefined|\[object|NaN/.test(h);

for (const lang of ['en', 'ar']) {
  A.S.prefs.lang = lang;
  A.applyLang();
  for (const t of TOPICS.concat('principles')) {
    const h = visit('#/answers/' + t),
      want = t === 'principles' ? DB.rules.length : DB.items.filter((x) => x.t.includes(t)).length;
    if (!want) continue;
    ok(clean(h), lang + ' ' + t + ' has no broken words');
    ok(doc.querySelectorAll('#faOut .fa-i').length === want, lang + ' ' + t + ' shows all ' + want);
    /* the marks count what is shown, and a press leaves those alone */
    doc.querySelectorAll('#faOut .fa-n button').forEach((b, i) => {
      const n = b.querySelector('b').textContent,
        btn = doc.querySelectorAll('#faOut .fa-n button')[i];
      btn.click();
      const left = doc.querySelectorAll('#faOut .fa-i').length;
      ok(A.fmtN(left) === n || String(left) === n, lang + ' ' + t + ' tally ' + n + ' = ' + left);
      doc.querySelectorAll('#faOut .fa-n button')[i].click();
    });
  }
  for (const x of DB.items.concat(DB.rules)) {
    A.closeSheets();
    A.answerSheet(x.id);
    const s = sheet(),
      h = s ? s.innerHTML : '';
    ok(s && clean(h), lang + ' opens: ' + x.id);
    ok(s && s.querySelectorAll('.fa-src a').length >= x.s.length, lang + ' sources: ' + x.id);
    ok(s && s.querySelectorAll('.fa-h').length === (x.h || []).length, lang + ' narrations: ' + x.id);
    ok(s && s.querySelectorAll('.fa-d li').length === (x.d || []).length, lang + ' views: ' + x.id);
    if (lang === 'ar') {
      /* names of books and sites aside, nothing English is left in an Arabic answer */
      const c = s.cloneNode(true);
      c.querySelectorAll('.refs,svg,.said .en,.tr').forEach((e) => e.remove());
      const left = c.textContent.match(/[A-Za-z]{3,}[^\u0600-\u06ff]*/g);
      ok(!left, 'ar only Arabic: ' + x.id + ' ' + (left || []).slice(0, 2));
    }
  }
}
A.closeSheets();

/* the way in and the way back */
A.S.prefs.lang = 'en';
A.applyLang();
const a = DB.items[0],
  b = DB.items[1];
A.answerSheet(a.id);
A.answerSheet(b.id);
ok(sheet().querySelector('h3').textContent === b.q[0], 'a second answer takes the place of the first');
ok(doc.querySelectorAll('.sheet:not(.out)').length === 1, 'sheets do not pile up');
sheet().querySelector('[data-a="fa-back"]').click();
ok(sheet().querySelector('h3').textContent === a.q[0], 'the arrow goes back to the first');
ok(sheet().querySelector('[data-a="fa-back"]').hidden, 'and is gone when there is nothing before it');
A.closeSheets();

/* the search: a question as it is typed, and the answer it must bring first */
const ASK = [
  ['camel milk', /camel/],
  ['does camel milk break wudu', /camel/],
  ['camle milk', /camel/],
  ['camel meat', /camel/],
  ['washing the dead', /dead|deceas/],
  ['wash dead person wudu', /dead|deceas/],
  ['nose bleed', /blood|nose/],
  ['toothpaste', /tooth|paste|brush/],
  ['inhaler', /inhal|asthma/],
  ['christmas gift', /gift/],
  ['christmas dinner', /christmas|meal|food|party|eat/],
  ['happy new year', /new-year|greeting|happy/],
  ['birthday', /birthday/],
  ['nail polish', /nail|polish/],
  ['forgot and ate', /forget/],
  ['لبن الإبل', /camel/],
  ['تغسيل الميت', /dead|deceas/],
  ['معجون الاسنان', /tooth|paste|brush/],
  ['بخاخ الربو', /inhal|asthma/],
  ['هدية الكريسماس', /gift/]
];
for (const [q, re] of ASK) {
  const r = A.answerFind(q).slice(0, 3);
  ok(
    r.some((x) => re.test(x.id)),
    'search "' + q + '" brings its answer; got ' + r.map((x) => x.id).join(', ')
  );
}
ok(!A.answerFind('mortgage calculator spreadsheet').length, 'what is not here is not guessed at');
/* each question finds itself, in either language */
for (const x of DB.items)
  for (const l of [0, 1]) {
    const r = A.answerFind(x.q[l]).slice(0, 6);
    ok(r.includes(x), 'finds itself: ' + x.id + ' "' + x.q[l] + '"; got ' + r.map((y) => y.id).join(', '));
  }

/* the days others keep: a way to the answers on the day, and on no other */
const DAY = {
  '2026-12-25': 'christmas',
  '2026-12-27': '',
  '2026-12-31': 'newyear',
  '2027-01-02': '',
  '2026-10-31': 'halloween',
  '2027-02-14': 'valentine',
  '2026-04-05': 'easter',
  '2027-03-28': 'easter',
  '2028-04-16': 'easter',
  '2027-04-01': ''
};
for (const k in DAY) {
  ok(A.othersDay(k) === DAY[k], 'the day ' + k + ' is ' + (DAY[k] || 'ordinary'));
  const m = A.othersDayRow(k).match(/#\/answers\/festivals\/?([a-z-]*)/);
  ok(!!m === !!DAY[k] && (!m || !m[1] || DB.items.some((x) => x.id === m[1])), 'its answer exists: ' + k);
}
ok(visit('#/').includes('#/answers/festivals'), 'Today offers it on 25 December');
ok(!errors.length, 'no script error' + (errors.length ? '\n' + errors.slice(0, 3).join('\n') : ''));
console.log('answers: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
