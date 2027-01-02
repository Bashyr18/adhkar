/* Interface smoke test: node tools/smoke.js
   Boots the real page in jsdom, opens every view (and each collection, reader, settings section and
   onboarding step), runs every view's mount, and fails on any thrown error or console.error.
   It also renders a Ramaḍān date and a non-Ramaḍān date and checks seasonal content follows the calendar. */
'use strict';
const path = require('path'),
  fs = require('fs');
const { JSDOM, VirtualConsole } = require(path.join(__dirname, '.node/node_modules/jsdom'));
const ROOT = path.join(__dirname, '..'),
  WEB = path.join(ROOT, 'web');
let fail = 0,
  pass = 0;
const ok = (c, msg) => {
  if (c) pass++;
  else {
    fail++;
    console.log('FAIL', msg);
  }
};

function boot(nowISO, state, setup) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('error', (...a) => errors.push(a.join(' ')));
  vc.on('jsdomError', (e) => errors.push(String((e && (e.stack || e.message)) || e)));
  const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>\n/g, '');
  const dom = new JSDOM(html, {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    url: 'https://appassets.androidplatform.net/index.html#/',
    virtualConsole: vc
  });
  const w = dom.window;
  const fixed = new Date(nowISO).getTime(),
    RealDate = w.Date;
  class FakeDate extends RealDate {
    constructor(...a) {
      if (a.length) super(...a);
      else super(fixed + (RealDate.now() - t0));
    }
    static now() {
      return fixed + (RealDate.now() - t0);
    }
  }
  const t0 = RealDate.now();
  w.Date = FakeDate;
  w.matchMedia = () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {}
  });
  Object.defineProperty(w.document, 'fonts', { value: { add() {}, delete() {} }, configurable: true });
  w.FontFace = class {
    load() {
      return new Promise(() => {});
    }
  };
  w.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  w.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.scrollTo = () => {};
  w.HTMLCanvasElement.prototype.getContext = () => null;
  if (state) w.localStorage.setItem('adhkar.v10', JSON.stringify(state));
  if (setup) setup(w);
  const order = [
    ...fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)
  ].map((m) => m[1]);
  for (const src of order) {
    try {
      w.eval(fs.readFileSync(path.join(WEB, src), 'utf8') + '\n//# sourceURL=' + src);
    } catch (e) {
      errors.push(src + ': ' + (e.stack || e));
    }
  }
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  return { w, errors };
}

function visit(env, hash) {
  const { w, errors } = env,
    before = errors.length;
  /* these tests often change the state directly; count that as a change, so a kept tab is never shown stale */
  try {
    w.A.rev++;
    w.location.hash = hash;
    w.A.render();
  } catch (e) {
    errors.push(hash + ': ' + (e.stack || e));
  }
  const html = w.document.getElementById('app').innerHTML;
  ok(
    errors.length === before,
    'no error on ' + hash + (errors.length > before ? '\n   ' + errors.slice(before).join('\n   ') : '')
  );
  ok(html.length > 200, 'content on ' + hash);
  /* accessibility: every control has a name a screen reader can say */
  const unnamed = [...w.document.querySelectorAll('#app button, #app a[href], #app [role="switch"]')].filter(
    (e) =>
      !e.textContent.trim() &&
      !e.getAttribute('aria-label') &&
      !e.getAttribute('title') &&
      !e.closest('[aria-hidden="true"]')
  );
  ok(
    !unnamed.length,
    'unnamed controls on ' +
      hash +
      ': ' +
      unnamed
        .slice(0, 3)
        .map((e) => e.outerHTML.slice(0, 120))
        .join(' | ')
  );
  return html;
}

const KEY = 'adhkar.v10';
const base = boot('2026-11-02T09:00:00Z');
ok(base.errors.length === 0, 'boot without errors' + (base.errors.length ? '\n   ' + base.errors.join('\n   ') : ''));
const A = base.w.A;
ok(typeof A.render === 'function', 'app booted');

/* a finished profile in London so every page has prayer times */
const S = A.S;
const themeBeforeSetup = S.prefs.theme;
S.prefs.theme = 'light';
A.applyTheme();
ok(!A.isLight() && S.prefs.theme === 'light', 'setup uses night without rewriting the saved theme');
S.profile.onboarded = true;
A.applyTheme();
ok(A.isLight() && base.w.document.documentElement.dataset.theme === 'light', 'day returns after setup');
S.prefs.theme = themeBeforeSetup;
A.applyTheme();
Object.assign(S.profile, { onboarded: true, name: 'Test' });
S.loc = {
  name: 'London',
  country: 'United Kingdom',
  cc: 'GB',
  lat: 51.5074,
  lng: -0.1278,
  tz: 'Europe/London',
  src: 'city'
};
const settled = JSON.parse(JSON.stringify(S));

/* Reading history survives damaged entries, repeated merges, and undo across midnight. */
{
  const { w } = boot('2027-02-18T12:00:00Z', settled);
  const a = w.A,
    k = a.quran,
    today = a.today(),
    yesterday = a.shift(today, -1);
  const backup = JSON.parse(a.exportJSON()),
    q = backup.state.quran;
  q.days[today] = [1, '1', 1, 0, 605, [2]];
  q.khatm.past = [null, { start: '2026-02-30', end: '2026-04-19' }, { start: yesterday, end: today }];
  q.khatm.from = -4;
  q.marks = [{ s: 1.5, a: 1, t: 1 }];
  q.lead.plan['fajr:usual'] = ['2', 'r3'];
  q.tw.to[yesterday] = '20';
  a.importJSON(JSON.stringify(backup), 'replace');
  const d = a.S.quran;
  ok(
    k.progress().past.length === 1 && k.on(today) === 1 && k.readToday(1),
    'valid pages and completions survive malformed entries once'
  );
  ok(
    d.khatm.from === 1 && !d.marks.length && d.tw.to[yesterday] === 20,
    'invalid reading coordinates cannot enter the view'
  );
  ok(k.passage(d.lead.plan['fajr:usual'][0]).s === 2, 'a numeric passage survives a backup as a number');
  const earlier = { start: '2025-01-01', end: '2025-01-30' };
  q.khatm.past = [earlier];
  a.mergeSync(JSON.stringify(backup));
  a.importJSON(JSON.stringify(backup), 'merge');
  ok(
    k.progress().past.length === 2 && k.progress().past[0].end === today,
    'equal-length histories unite once across sync and import'
  );
  k.begin(30, 1, 'day', a.shift(today, 1));
  k.log(2, 2, 'read');
  ok(k.khatm().read === 0 && k.on(today) === 2, 'reading before a scheduled start stays in the daily record only');
  k.undo(k.log(9, 10, 'read', yesterday));
  ok(k.on(today) === 2 && !k.on(yesterday), 'undo belongs to the original reading day');
  k.begin(30, 1, 'day');
  const had = k.log(1, k.juz(1).end, 'read');
  ok(!!a.S.ramadan.khatm.juz[1], 'the last page joins the two reading records');
  k.undo(had);
  ok(!a.S.ramadan.khatm.juz[1] && !k.khatm().read, 'undo restores the linked reading record too');
  const night = k.twOn(today);
  if (night) {
    a.S.quran.tw.to[today] = 1;
    const revised = k.twOn(today);
    ok(
      revised.from <= revised.to && k.twPages(revised).n > 0,
      'a shorter recorded night never gives a backwards range'
    );
  }
  w.close();
}

/* The native plan must still make sense if the app stays closed for several weeks. */
{
  const { w } = boot('2026-11-02T09:00:00Z', settled);
  const a = w.A,
    k = a.quran,
    d = a.S.quran,
    day = a.today();
  d.rem.khatm = 'fajr';
  d.rem.hifz = 'asr';
  k.begin(30, 1, 'day', a.shift(day, 2));
  const rings = k.rings(35);
  ok(
    rings.length === 30 && rings[0].id === 'qkhatm-' + a.shift(day, 2),
    'a future start arms its first day and no empty revision alerts'
  );
  ok(
    rings[29].id === 'qkhatm-' + a.shift(day, 31) && rings[29].b === '604 pages',
    'a plan with no further reading reaches its last day'
  );
  k.setLevel(1, 1, 3);
  const revision = k.rings(35).filter((r) => r.id.startsWith('qhifz-'));
  ok(revision.length === 21 && revision[0].id.endsWith(a.shift(day, 14)), 'revision starts on the actual due date');
  a.S.loc = { name: 'Tokyo', lat: 35.67, lng: 139.65, tz: 'Asia/Tokyo' };
  const card = a.cardRings(35).find((r) => r.id.startsWith('sc-'));
  ok(
    card && a.keyAt(card.at) === card.id.slice(3) && a.parts(card.at).h === 10,
    'day cards use the city clock, including when the device is elsewhere'
  );
  w.close();
}

/* Modal clocks: the top sheet owns input, and the page underneath rests until Back. */
{
  let clock;
  const { w } = boot('2026-12-01T13:00:00Z', settled, (w) => {
    const every = w.setInterval;
    w.setInterval = function (fn, ms, ...args) {
      if (fn.name === 'updateClock') {
        clock = fn;
        return 0;
      }
      return every.call(this, fn, ms, ...args);
    };
  });
  const a = w.A;
  let draws = 0;
  a.skyTick = () => draws++;
  const first = a.sheet('Example', '<button>One</button>');
  const second = a.sheet('Example', '<button>Two</button>');
  clock();
  ok(first.el.inert && !second.el.inert && draws === 0, 'only the top sheet is interactive and Today is quiet');
  a.handleBack();
  clock();
  ok(second.closed && !first.closed && !first.el.inert && draws === 0, 'Back restores the previous sheet alone');
  a.handleBack();
  clock();
  ok(first.closed && draws === 1, 'Today resumes on the next tick after the last sheet');
  const k = a.quran,
    can = k.canLead;
  k.setLevel(1, 604, 3);
  let scans = 0;
  k.canLead = function () {
    scans++;
    return can();
  };
  const shelf = k.shelf();
  ok(
    scans === 1 && shelf.lead.fajr.length === 3 && shelf.lead.isha.length === 3,
    'one scan fills every widget suggestion'
  );
  w.close();
}

/* The reader can shrink to zero while rotating, and overscroll can go past either end. */
{
  const env = boot('2026-12-01T13:00:00Z', settled),
    w = env.w,
    a = w.A;
  w.innerWidth = 390;
  visit(env, '#/q/42');
  const track = w.document.querySelector('#qrTrack');
  a.acts['q-done']();
  a.acts['q-done']();
  a.acts['q-undo']();
  ok(!a.quran.on(a.today()), 'a second tap does not replace the first undo with a no-op');
  let frame;
  w.requestAnimationFrame = (fn) => {
    frame = fn;
    return 42;
  };
  function scroll(left) {
    track.scrollLeft = left;
    track.dispatchEvent(new w.Event('scroll'));
    frame();
  }
  scroll(0);
  ok(a.quran.ui.at() === 42, 'a zero-width scroll preserves the current page');
  Object.defineProperty(track, 'clientWidth', { value: 320 });
  scroll(500);
  ok(a.quran.ui.at() === 1, 'overscroll before the first page stays on the first page');
  scroll(-320 * 700);
  ok(a.quran.ui.at() === 604, 'overscroll beyond the final page stays on the final page');
  visit(env, '#/');
  w.close();
}

const views = [
  'modesty',
  'journal',
  'qada',
  '',
  'adhkar',
  'tracker',
  'salah',
  'profile',
  'insights',
  'calendar',
  'print',
  'jumuah',
  'answered',
  'deeds',
  'ramadan',
  'qibla',
  'month',
  'night',
  'duha',
  'location',
  'search',
  'saved'
];
views.forEach((v) => visit(base, '#/' + v));
base.w.DATA.collections.forEach((c) => {
  visit(base, '#/c/' + c.id);
  visit(base, '#/r/' + c.id + '/0' + (c.perPrayer ? '/fajr' : ''));
});
['appearance', 'reading', 'prayer', 'notifications', 'device', 'data', 'about'].forEach((s) =>
  visit(base, '#/settings/' + s)
);

/* Phase 3 states: journal with entries, iqāmah and silence on, memorise at every level */
S.journal.items.push(
  { id: 'a', text: 'Guidance for my family', tag: 'Family', since: '2026-10-01' },
  { id: 'b', text: 'A cure', since: '2026-09-01', done: '2026-10-20' }
);
S.iqama.on = true;
S.silence.on = true;
['#/journal', '#/salah', '#/settings/prayer', '#/settings/notifications'].forEach((h) => visit(base, h));
ok(/Iqāmah/.test(visit(base, '#/salah')), 'iqāmah shown on the Ṣalāh rows');
ok(base.w.A.duaPick('2026-11-02').id === 'a', 'only open duʿāʾs are picked for nudges');
visit(base, '#/r/morning/3');
/* memorise lives behind a small button beside Save and Share; its levels appear once it is tapped */
ok(!base.w.document.querySelector('[data-a="memo"]'), 'memorise levels stay out of the way until asked for');
base.w.document.querySelector('[data-a="memo-open"]').click();
[1, 2, 3].forEach((lv) => {
  const b = base.w.document.querySelector('[data-a="memo"][data-v="' + lv + '"]');
  ok(!!b, 'memorise level ' + lv + ' button');
  if (b) {
    b.click();
    const hid = base.w.document.querySelectorAll('.rd-ar.memo .mw').length;
    ok(hid > 0, 'memorise level ' + lv + ' hides words (' + hid + ')');
  }
});

/* travel: 400 km from home shortens ẓuhr, ʿaṣr and ʿishāʾ */
S.travel.home = { name: 'Lagos', lat: 6.5244, lng: 3.3792 };
S.loc = { name: 'Abuja', country: 'Nigeria', cc: 'NG', lat: 9.0765, lng: 7.3986, tz: 'Africa/Lagos', src: 'city' };
ok(!!base.w.A.travelling(), 'travelling 500 km from home');
ok(!/iqm trv/.test(visit(base, '#/salah')), 'distance alone never selects shortening');
S.travel.day = base.w.A.today();
ok(/2 rakʿahs/.test(visit(base, '#/salah')), 'shortened prayers marked');
S.travel.day = '';
ok(
  !/Travelling\?/.test(visit(base, '#/')) && base.w.document.querySelector('[data-a="journey"]'),
  'Today keeps the Travel shortcut without repeating the question'
);
ok(/Travelling\?/.test(visit(base, '#/salah')), 'Ṣalāh suggests travel beyond the home threshold');
base.w.A.acts.journey();
base.w.document.querySelector('[data-stay]').click();
ok(
  !/Travelling\?/.test(visit(base, '#/salah')) && !base.w.A.travelToday() && !!base.w.A.travelling(),
  'declining a trip quiets today without changing home or prayer rules'
);
S.travel.dismissed = '';
S.travel.home = { name: 'Abuja', lat: 9.0765, lng: 7.3986 };
ok(!base.w.A.travelling(), 'not travelling at home');
S.loc = {
  name: 'London',
  country: 'United Kingdom',
  cc: 'GB',
  lat: 51.5074,
  lng: -0.1278,
  tz: 'Europe/London',
  src: 'city'
};
S.travel.home = null;

/* cycle: the habit is learned, the start is predicted and prompted, never applied by itself */
S.profile.gender = 'f';
S.excused.cycles = [
  { from: '2026-07-10', to: '2026-07-16' },
  { from: '2026-08-07', to: '2026-08-13' },
  { from: '2026-09-04', to: '2026-09-10' },
  { from: '2026-10-03', to: '2026-10-09' }
];
let cyc = base.w.A.cycle();
ok(cyc.len === 7 && cyc.gap === 28 && cyc.learned, 'habit learned: ' + JSON.stringify(cyc));
ok(cyc.next === '2026-10-31' && cyc.due, 'next start predicted and due: ' + cyc.next);
ok(/Your days may/.test(visit(base, '#/')), 'gentle prompt on Today');
ok(!S.excused.on, 'break never starts by itself');
ok(/usual days/.test(visit(base, '#/profile')), 'cycle card shows the habit');
S.excused.on = true;
S.excused.since = '2026-10-27';
ok(base.w.A.cycle().usualDone && /signs of purity/.test(visit(base, '#/')), 'purity prompt at the usual length');
S.excused.on = false;
S.excused.since = null;
S.excused.cycles = [];
S.profile.gender = '';

/* every setting survives a restart (the loader keeps only keys it knows) */
Object.assign(S.prefs, { lang: 'ar' });
S.notif.morning.from = 'sunrise';
S.notif.evening.from = 'maghrib';
S.excused.habit = { len: 6, gap: 27 };
S.excused.remind = true;
S.excused.snooze = '2026-11-01';
S.travel.km = 95;
S.iqama.on = true;
S.silence.on = true;
S.journal.nudge.adhan = 'maghrib';
const again = boot('2026-11-02T09:00:00Z', JSON.parse(JSON.stringify(S))).w.A.S;
ok(
  again.prefs.lang === 'ar' && again.notif.morning.from === 'sunrise' && again.notif.evening.from === 'maghrib',
  'language and adhkār windows persist'
);
ok(
  again.excused.habit &&
    again.excused.habit.gap === 27 &&
    again.excused.remind === true &&
    again.excused.snooze === '2026-11-01',
  'cycle settings persist'
);
ok(
  again.travel.km === 95 && again.iqama.on && again.silence.on && again.journal.nudge.adhan === 'maghrib',
  'travel, iqāmah, silence and nudges persist'
);
S.prefs.lang = 'en';
S.notif.morning.from = 'fajr';
S.notif.evening.from = 'asr';
S.excused.habit = null;
S.excused.remind = false;

/* every hadith on the content pages is shown verbatim (Arabic and the sunnah.com translation) */
const HD = base.w.HADITH;
base.w.A.DEEDS.forEach((d) => {
  const k = d.refs[0].u.replace('https://sunnah.com/', '');
  ok(HD[k] && HD[k].ar && HD[k].en, 'verbatim hadith for deed ' + d.id + ' (' + k + ')');
});
[
  'bukhari:1145',
  'abudawud:521',
  'tirmidhi:3499',
  'abudawud:1048',
  'tirmidhi:3585',
  'muslim:482',
  'muslim:2732',
  'abudawud:1536',
  'bukhari:1154',
  'abudawud:2540',
  'bukhari:990',
  'muslim:720',
  'muslim:748',
  'bukhari:1147',
  'abudawud:1502'
].forEach((k) => ok(HD[k], 'verbatim hadith ' + k));
ok(!/كَرِيمٌ/.test(HD['tirmidhi:3513'].ar), 'Laylat al-Qadr duʿāʾ without the unestablished addition');

/* nifās: kept out of the monthly habit, prompts at forty days */
S.profile.gender = 'f';
S.excused.cycles = [
  { from: '2026-08-07', to: '2026-08-13' },
  { from: '2026-09-04', to: '2026-09-10' }
];
S.excused.on = true;
S.excused.kind = 'nifas';
S.excused.since = '2026-09-20';
ok(base.w.A.cycle().nifas && base.w.A.cycle().usualDone, 'nifās counted to forty days');
ok(/Forty days have passed/.test(visit(base, '#/')), 'forty-day prompt on Today');
base.w.A.setExcused(false);
ok(S.excused.cycles.length === 2 && S.excused.nifas.length === 1, 'nifās not added to the cycle history');
S.excused.cycles = [];
S.excused.nifas = [];
S.excused.days = {};
S.excused.ended = {};
S.excused.endedAt = 0;
S.profile.gender = '';
ok(/Not perfumed/.test(visit(base, '#/modesty')), 'dress guide renders');

/* a prayer cannot be logged before its time; the last third is shown as a span */
{
  const A2 = base.w.A,
    k = A2.today(),
    t = A2.pday(k),
    now = base.w.Date.now();
  const future = A2.PRAYERS.filter((p) => t[p] > now)[0],
    past = A2.PRAYERS.filter((p) => t[p] <= now).slice(-1)[0];
  if (future) ok(!A2.canLog(k, future), 'cannot log ' + future + ' before its time');
  if (past) ok(A2.canLog(k, past), 'can log ' + past + ' after its time');
  ok(!A2.canLog(A2.shift(k, 1), 'fajr'), 'cannot log tomorrow');
  ok(
    /→/.test(visit(base, '#/night')) && /At its start/.test(visit(base, '#/night')),
    'last third shown as a span with wake choices'
  );
  S.notif.night.off = 60;
  ok(
    A2.thirdWake(t) <= t.nextFajr - 15 * 60000 && A2.thirdWake(t) >= t.lastThird,
    'wake time stays inside the last third'
  );
  S.notif.night.off = 0;
}

/* Night reminders use the preceding sunset after midnight. Each new night gets its own Fajr. */
{
  let synced;
  const night = boot('2026-11-03T00:05:00Z', settled, (w) => {
    w.AndroidBridge = { sync: (json) => (synced = JSON.parse(json)) };
  });
  const { w } = night,
    a = w.A,
    doc = w.document,
    min = 60000;
  const t = a.pday('2026-11-02'),
    next = a.pday('2026-11-03');
  a.S.notif.enabled = true;
  a.S.notif.night.on = true;
  ok(a.thirdWake(t, 1) === t.nextFajr - min, 'one minute before Fajr is allowed');
  ok(a.thirdWake(t, 480) === t.lastThird, 'long custom lead clamps to the start of the last third');
  ok(Number.isNaN(a.thirdWake({ lastThird: NaN, nextFajr: t.nextFajr }, 45)), 'no wake without a last third');
  const now = a.now(),
    at = t.nextFajr - 37 * min;
  ok(a.nextThirdWake(now, 37).at === at, 'after midnight uses this morning before Fajr');
  ok(a.nextThirdWake({ ...now, now: at }, 37).at === next.nextFajr - 37 * min, 'at wake rolls to the next night');
  visit(night, '#/night');
  doc.querySelector('[data-a="third-custom"]').click();
  const input = doc.querySelector('#third-minutes'),
    save = input.form.querySelector('button');
  function enter(value) {
    input.value = value;
    input.dispatchEvent(new w.Event('input'));
  }
  for (const v of ['', '-1', '0', '1.5', '481']) {
    enter(v);
    ok(save.disabled, 'reject invalid wake lead ' + v);
  }
  enter('480');
  ok(doc.querySelector('#third-preview').textContent.includes(a.fmtTxt(t.lastThird)), 'preview shows clamped time');
  enter('٣٧');
  save.click();
  ok(synced.notif.night.beforeFajr === 37 && synced.notif.night.on, 'custom night lead reaches native sync');
  ok(
    doc.querySelector('[data-a="third-custom"][aria-pressed="true"]') &&
      doc.querySelector('[data-a="alarm"]').textContent.includes(a.fmtTxt(at)),
    'custom choice and alarm agree'
  );
  ok(
    visit(night, '#/settings/notifications').includes(a.thirdWakeText(a.nextThirdWake())),
    'settings show the same wake'
  );
  const backup = a.exportJSON();
  ok(a.readBackup(backup).notif.night.beforeFajr === 37, 'backup retains the custom lead');
  const old = JSON.parse(backup);
  old.state.notif.night = { on: true, off: -30 };
  a.importJSON(JSON.stringify(old));
  ok(a.thirdWake(t) === t.lastThird - 30 * min, 'older backups keep the early preset');
  a.importJSON(backup);
  a.S.prefs.lang = 'ar';
  ok(visit(night, '#/night').includes('قبل الفجر بـ ٣٧'), 'custom wake shown in Arabic');
  a.S.prefs.lang = 'en';
  doc.querySelector('[data-a="third-off"][data-v="30"]').click();
  ok(!synced.notif.night.beforeFajr && a.thirdWake(t) === t.lastThird + 30 * min, 'preset clears custom lead');
  ok(!night.errors.length, 'night editor ran cleanly: ' + night.errors.join(' '));
  w.close();
}

const fresh = boot('2026-11-02T09:00:00Z');
for (let i = 0; i < 6; i++) {
  const h = visit(fresh, '#/welcome');
  ok(/class="ob/.test(h), 'onboarding step ' + i);
  const doc = fresh.w.document,
    who = doc.querySelector('[data-a="ob-gender"]');
  if (who) who.click();
  const nx = doc.querySelector('[data-a="ob-name"], [data-a="ob-next"], [data-a="ob-notif"]');
  if (!nx) break;
  try {
    nx.click();
  } catch (e) {
    fresh.errors.push(String(e));
  }
}

{
  const env = boot('2026-11-24T12:00:00Z');
  const { w } = env;
  visit(env, '#/welcome');
  const find = (action) => w.document.querySelector('[data-a="ob-' + action + '"]');
  find('quick').click();
  ok(!!find('locate'), 'quick setup opens location');
  find('next').click();
  ok(!!find('notif'), 'quick setup keeps reminder consent');
  find('back').click();
  find('back').click();
  ok(!!find('quick'), 'back from quick setup returns to the welcome screen');
  for (let i = 0; i < 4; i++) w.A.obNext();
  ok(!!find('try') && !w.document.querySelector('.ct-hand,.ct-ref,.ct-demo'), 'practice waits for Try it');
  find('try').click();
  ok(
    !!w.document.querySelector('.ct[data-k="start"] .ct-mini .ct-hand') &&
      !!w.document.querySelector('.ct-card .ct-ref'),
    'practice shows the hand and its source'
  );
  find('next').click();
  ok(!w.document.querySelector('.ct'), 'leaving stops the lesson');
  w.close();
}

/* New settings are on, while explicit choices survive backup and reload. */
{
  let requests = 0,
    checks = 0;
  const install = (w) => {
    w.AndroidBridge = {
      updateCan: () => 'yes',
      updateCheck: () => {
        checks++;
      },
      requestNotifications: () => {
        requests++;
        return false;
      },
      notificationState: () => JSON.stringify({ granted: phone.granted, exact: phone.exact, nextAt: 0 }),
      batteryOk: () => phone.battery,
      overlayOk: () => phone.over,
      dndOk: () => phone.quiet,
      openSettings: (which) => opened.push(which),
      openBattery: () => opened.push('battery'),
      openOverlay: () => opened.push('over'),
      openDndAccess: () => opened.push('quiet')
    };
  };
  const phone = { granted: false, exact: false, battery: false, over: false, quiet: false },
    opened = [];
  const env = boot('2026-11-24T12:00:00Z', null, install),
    w = env.w,
    A = w.A;
  for (let i = 0; i < 3; i++) A.obNext();
  const doc = w.document;
  ok(
    doc.querySelector('[data-a="ob-reminders"]').getAttribute('aria-checked') === 'true' &&
      !doc.querySelector('[data-a="upd-auto"]') &&
      A.S.upd.auto &&
      A.S.prefs.widgets &&
      A.S.prefs.nudge.on &&
      A.S.prefs.nudge.over,
    'fresh reminder, widget and update choices are on'
  );
  A.upd.autoCheck();
  ok(checks === 0 && requests === 0, 'setup gives users a choice before asking or checking');
  doc.querySelector('[data-a="ob-notif"]').click();
  ok(doc.querySelector('[data-a="ob-notif"]').disabled, 'permission prompt stays on the reminder step');
  w.__native.onPermission('notifications', false);
  const missing = () => doc.querySelectorAll('.ob-check .rc-ck:not(.ok)').length,
    button = (n) => doc.querySelector('.ob-check [data-a="' + n + '"]');
  ok(missing() === 4 && !!button('os-settings'), 'a refusal shows what the phone has not allowed');
  ok(!!button('ob-next') && !button('ob-allow'), 'with notifications refused nothing more is asked');
  A.acts['ob-back']();
  ok(!!doc.querySelector('[data-a="ob-notif"]'), 'back from the list returns to the choices');
  phone.granted = true;
  doc.querySelector('[data-a="ob-notif"]').click();
  ok(missing() === 3 && requests === 1, 'an allowed phone is not asked again');
  button('ob-allow').click();
  ok(opened.join() === 'exact', 'exact timing is asked for first');
  phone.exact = true;
  w.__native.onResume();
  ok(missing() === 2, 'coming back shows what was allowed');
  button('ob-allow').click();
  button('ob-allow').click();
  ok(opened.join() === 'exact,battery,over' && !button('ob-allow'), 'each permission is asked for once');
  ok(!!button('ob-next') && missing() === 2, 'setup goes on, whatever was refused');
  phone.battery = phone.over = true;
  w.__native.onResume();
  ok(!missing() && !button('ob-allow'), 'with everything allowed only Continue is left');
  A.S.silence.on = true;
  ok(
    A.phoneMissing()
      .map((x) => x.id)
      .join() === 'quiet',
    'Do Not Disturb is asked for only when silencing is on'
  );
  A.S.silence.on = false;
  A.S.loc = { name: 'Lagos', country: 'Nigeria', cc: 'NG', lat: 6.45, lng: 3.39, tz: 'Africa/Lagos', src: 'city' };
  phone.exact = false;
  ok(/data-w="exact"/.test(A.V.salah([]).html), 'Ṣalāh says when reminders may be late');
  ok(/rc-ck/.test(A.V.settings(['notifications']).html), 'Reminders lists what the phone must allow');
  phone.exact = true;
  ok(!/rc-ck/.test(A.V.settings(['notifications']).html), 'with nothing missing the list is not shown');
  A.S.profile.onboarded = true;
  A.S.hints.overNote = 1;
  phone.granted = phone.exact = phone.battery = phone.quiet = false;
  A.S.silence.on = true;
  visit(env, '#/');
  const setup = () => doc.querySelector('.phone-setup details');
  ok(
    setup() && !setup().open && setup().querySelectorAll('.rc-ck').length === 4,
    'Today lists only missing permissions'
  );
  setup().querySelector('summary').click();
  opened.length = 0;
  setup().querySelector('[data-w="notifications"]').click();
  phone.granted = true;
  w.__native.onResume();
  ok(setup().open && setup().querySelectorAll('.rc-ck').length === 3, 'return keeps the unfinished list open');
  setup().querySelector('[data-w="exact"]').click();
  setup().querySelector('[data-a="ob-battery"]').click();
  setup().querySelector('[data-a="dnd-access"]').click();
  ok(opened.join() === 'notifications,exact,battery,quiet', 'each missing permission opens its own screen');
  phone.exact = phone.battery = phone.quiet = true;
  w.__native.onResume();
  ok(!setup(), 'finishing removes the entry');
  phone.over = false;
  A.S.prefs.nudge.over = false;
  A.S.prefs.lang = 'ar';
  visit(env, '#/');
  ok(setup().textContent.includes('أكمل الإعداد'), 'the checklist is localised');
  setup().querySelector('[data-a="nudge-access"]').click();
  ok(!A.S.prefs.nudge.over && opened.at(-1) === 'over', 'countdown access leaves the island switched off');
  A.S.silence.on = false;
  A.S.notif.enabled = false;
  phone.battery = phone.exact = phone.granted = false;
  visit(env, '#/');
  ok(!setup(), 'deliberately disabled reminders and overlay do not prompt');
  A.S.notif.enabled = true;
  A.S.prefs.lang = 'en';
  A.S.loc = null;
  ok(requests === 1 && A.S.notif.enabled, 'the default choice prompts once and system denial is independent');
  A.S.notif.enabled = false;
  A.S.prefs.widgets = false;
  A.S.prefs.nudge.on = false;
  A.S.upd.auto = false;
  const restored = boot('2026-11-24T12:00:00Z', JSON.parse(A.exportJSON()).state);
  const p = restored.w.A.S;
  ok(!p.notif.enabled && !p.upd.auto && !p.prefs.widgets && !p.prefs.nudge.on, 'explicit opt-outs survive reload');
  const older = A.readBackup(JSON.stringify({ app: 'adhkar', state: { v: 10, profile: { onboarded: true } } }));
  ok(!older.notif.enabled && older.upd.auto, 'an older record asks before reminding, and hears of updates');
  ok(
    older.prefs.nudge.over && older.prefs.nudge.auto && older.prefs.nudgeV === 1,
    'older states move once to the island over other apps, counting on its own (Android still asks its permission)'
  );
  w.close();
  restored.w.close();
}

/* Google Play updates its own copies: one from there asks nobody for a version, even with a newer one on record. */
{
  let checks = 0;
  const env = boot(
      '2026-11-24T12:00:00Z',
      { ...settled, upd: { auto: true, v: '99.0', out: 1, notes: 'New' } },
      (w) => {
        w.AndroidBridge = { updateCan: () => 'store', version: () => '14.20.0', updateCheck: () => checks++ };
      }
    ),
    A = env.w.A;
  A.upd.autoCheck();
  A.upd.check(true);
  A.upd.offer();
  ok(
    !checks && !A.upd.ready() && !A.upd.chip() && !env.w.document.querySelector('.up-sheet'),
    'a copy from Google Play asks nothing and offers nothing'
  );
  env.w.close();
}

/* Where Play can be asked, its answer is offered once and quietly, with no number made up; pressed, Play does the rest. */
{
  let checks = 0,
    got = 0;
  const env = boot(
      '2026-11-24T12:00:00Z',
      { ...settled, upd: { auto: true, v: '99.0', notes: 'From GitHub' } },
      (w) => {
        w.AndroidBridge = {
          updateCan: () => 'play',
          version: () => '14.25.1',
          updateCheck: () => checks++,
          updateGet: () => got++
        };
      }
    ),
    A = env.w.A,
    d = env.w.document,
    say = (o) => env.w.__native.onUpdate(JSON.stringify(o));
  ok(!A.upd.ready(), "GitHub's number means nothing to a copy from Google Play");
  A.upd.autoCheck();
  A.upd.autoCheck();
  ok(checks === 1, 'Play is asked once at a launch');
  say({ state: 'none' });
  ok(!A.upd.ready() && !d.querySelector('.up-sheet'), 'with nothing newer on Play nothing is said');
  A.upd.check(false);
  say({ state: 'found', code: 96 });
  const sheet = d.querySelector('.up-sheet');
  ok(
    A.upd.ready() &&
      sheet &&
      A.upd.chip() &&
      !/99\.0|GitHub/.test(sheet.textContent) &&
      /14\.25\.1/.test(sheet.textContent),
    'a newer version on Play is offered, with no number or notes that Play did not give'
  );
  A.upd.get();
  ok(got === 1 && !A.upd.busy, 'the key hands over to Google Play');
  A.upd.offer();
  ok(!d.querySelector('.sheet:not(.out) .up-sheet'), 'and it is not offered again for three days');
  env.w.close();
}

/* A switch in setup changes itself: the page, its glass and its gold button stay the same nodes, so nothing flashes. */
{
  const env = boot('2026-11-24T12:00:00Z', null, (w) => {
      w.AndroidBridge = {
        updateCan: () => 'yes',
        notificationState: () => JSON.stringify({ granted: false, exact: false, nextAt: 0 }),
        batteryOk: () => false,
        overlayOk: () => false,
        dndOk: () => false
      };
    }),
    doc = env.w.document,
    A = env.w.A,
    $ = (s) => doc.querySelector(s),
    rows = () => [...doc.querySelectorAll('.ob .set .t')].map((x) => x.textContent).join();
  A.S.loc = { name: 'Lagos', country: 'Nigeria', cc: 'NG', lat: 6.45, lng: 3.39, tz: 'Africa/Lagos', src: 'city' };
  for (let i = 0; i < 3; i++) A.obNext();
  const box = $('.ob'),
    back = $('.ob-top .back'),
    go = $('[data-a="ob-notif"]'),
    sw = $('[data-a="nudge-on"]'),
    was = sw.getAttribute('aria-checked'),
    full = rows();
  sw.click();
  ok(sw === $('[data-a="nudge-on"]') && sw.getAttribute('aria-checked') !== was, 'the switch itself turns');
  ok(box === $('.ob') && back === $('.ob-top .back') && go === $('[data-a="ob-notif"]'), 'the page around it stays');
  $('[data-a="ob-quiet"]').click();
  ok(go.isConnected && back.isConnected && A.S.silence.on, 'and so for silencing the phone');
  $('[data-a="ob-reminders"]').click();
  ok(box.isConnected && !$('[data-k="morning"]') && !$('.ob-notif'), 'reminders off takes its rows away');
  ok(/Continue/.test(go.textContent) && go.isConnected, 'and the same button now says Continue');
  $('[data-a="ob-reminders"]').click();
  ok(rows() === full && !!$('.ob-notif') && !env.errors.length, 'on again puts them back in their order');
  env.w.close();
}

/* The counting speed: one choice for every dhikr, exact, kept, and offered until it is made. */
{
  const env = boot('2026-11-24T12:00:00Z', settled),
    { A } = env.w,
    doc = env.w.document,
    all = env.w.DATA.tasbih,
    at1 = all.map((t) => A.pace.rep(t));
  visit(env, '#/settings/reading');
  const key = (v) => doc.querySelector('.spd [data-v="' + v + '"]');
  ok(key(1).getAttribute('aria-pressed') === 'true' && !!key(1.5) && !!key(2), 'three speeds, 1× to begin with');
  for (const x of [1.5, 2]) {
    key(x).click();
    ok(
      A.S.prefs.speed === x && key(x).getAttribute('aria-pressed') === 'true' && A.S.hints.speed === 1,
      'chosen ' + x + '×'
    );
    ok(
      all.every((t, i) => Math.abs(A.pace.rep(t) - at1[i] / x) <= 1),
      'every dhikr takes its time over ' + x
    );
  }
  ok(A.pace.touch() === 'heavy', 'the touch is firmest at 2×');
  A.S.paceMs = { 'trk:x': 3000 };
  ok(A.pace.rep({ uid: 'trk:x', ar: 'ا' }) === 1500, 'your own learnt pace quickens with it');
  const again = boot('2026-11-24T12:00:00Z', JSON.parse(A.exportJSON()).state);
  ok(again.w.A.pace.x() === 2, 'the speed is kept');
  again.w.close();
  A.S.prefs.speed = 9;
  ok(A.pace.x() === 1, 'a speed there is not counts as 1×');
  A.pace.setSpeed(1);
  ok(all.every((t, i) => A.pace.rep(t) === at1[i]) && A.pace.touch() === 'tick', 'back at 1× all is as it was');
  ok(!doc.querySelector('.dnudge [data-a="speed-pick"]') && !env.errors.length, 'nothing is added to the island');
  env.w.close();
}

/* a dhikr that left the app leaves every page of an older record working */
{
  const env = boot('2026-11-24T08:00:00Z', {
    ...settled,
    saved: ['raditu', 'kursi'],
    favs: ['raditu', 'kursi'],
    counts: { '2026-11-24': { morning: { raditu: 3, kursi: 1 } } }
  });
  for (const h of ['#/', '#/adhkar', '#/c/morning', '#/r/morning/0', '#/saved', '#/tracker', '#/insights', '#/learn'])
    visit(env, h);
  ok(!env.errors.length, 'a removed dhikr in an older record breaks no page ' + env.errors.join(' | '));
  ok(
    env.w.A.items('morning').length === 20 && env.w.A.items('evening').length === 17,
    'twenty adhkār in the morning and seventeen in the evening'
  );
  {
    /* the three hundreds: only for those who choose them, and the choice never opens a finished session */
    const A = env.w.A,
      three = (c) => A.items(c).filter((x) => ['sub100', 'hamd100', 'akbar100'].includes(x.id)).length,
      day = A.sessionDay('morning'),
      sw = () => env.w.document.querySelector('[data-a="hundreds"]');
    visit(env, '#/c/morning');
    ok(
      sw() && sw().getAttribute('aria-checked') === 'false' && !three('morning') && !three('evening'),
      'the three hundreds are off by themselves, and their switch is under the list'
    );
    A.items('morning').forEach((x) => A.setCnt(day, 'morning', x.id, x.target || 1));
    ok(!!A.S.done[day + '|morning'], 'a morning is whole without them');
    A.acts.hundreds(sw());
    ok(three('morning') === 3 && three('evening') === 3, 'chosen, they are in both lists');
    ok(!!A.S.done[day + '|morning'] && A.progress(day, 'morning').complete, 'and a finished morning stays finished');
    delete A.S.done[day + '|morning'];
    ok(!A.progress(day, 'morning').complete, 'an unfinished one waits for them');
    A.acts.hundreds(sw());
    ok(!three('morning') && !!A.S.done[day + '|morning'], 'put away again, the morning is whole');
    delete A.S.done[day + '|morning'];
    A.items('morning').forEach((x) => A.setCnt(day, 'morning', x.id, 0));
    A.S.prefs.hundreds = true;
  }
  {
    /* those added on 1 January 2027: whole in every way, and a morning finished before them stays finished */
    const A = env.w.A,
      added = ['fitrah', 'rabban', 'sub100', 'hamd100', 'akbar100', 'azeem', 'istighfar100'],
      of = (c) => A.items(c).filter((x) => added.includes(x.id)),
      day = '2026-11-20';
    ok(
      of('morning')
        .map((x) => x.id + x.target)
        .join() === 'fitrah1,rabban1,sub100100,hamd100100,akbar100100,azeem100,istighfar100100',
      'the added adhkār and their numbers, in their order'
    );
    ok(
      of('evening')
        .map((x) => x.id)
        .join() === 'fitrah,sub100,hamd100,akbar100,azeem',
      'raḍītu and the hundred of istighfār are of the morning only'
    );
    ok(
      [...of('morning'), ...of('evening')].every(
        (x) => x.ar && x.tr && x.en && x.note && x.refs.length && A.audio.files(x).length === 1
      ),
      'each has its words, meaning, source and recording'
    );
    ok(
      /^أَصْبَحْنا/.test(of('morning')[0].ar) && /^أَمْسَيْنَا/.test(of('evening')[0].ar),
      'the fiṭrah is said for the morning in the morning and for the evening in the evening'
    );
    A.S.done[day + '|morning'] = 1;
    const old = A.progress(day, 'morning');
    ok(
      old.whole || old.done === old.total || old.pct === 1 || old.pct === 100,
      'a morning finished before stays whole ' + JSON.stringify(old)
    );
    A.setCnt(day, 'morning', 'fitrah', 1);
    ok(!!A.S.done[day + '|morning'], 'and saying an added one does not open it');
    added.forEach((id) => A.setCnt(A.today(), 'morning', id, 100));
    ok(!A.S.done[A.today() + '|morning'], 'the added ones alone do not finish a morning');
    A.items('morning').forEach((x) => A.setCnt(A.today(), 'morning', x.id, x.target || 1));
    ok(!!A.S.done[A.today() + '|morning'], 'all of them do');
    delete A.S.done[day + '|morning'];
    A.S.prefs.hundreds = false;
  }
  {
    const A = env.w.A,
      find = (c) => A.items(c).filter((x) => x.id === 'tahlil')[0],
      was = A.S.prefs.tahlil;
    A.S.prefs.tahlil = 10;
    ok(find('morning').target === 10 && find('evening').target === 10, 'the tahlīl is ten by itself');
    A.S.prefs.tahlil = 100;
    ok(
      find('morning').target === 100 && find('evening').target === 100 && /3293/.test(find('morning').refs[0].l),
      'and the hundred of the day, with its own reference, by choice'
    );
    A.S.prefs.tahlil = was;

    /* After-Ṣalāh 3 Quls: 1× (Abū Dāwūd 1523) and 3× (Abū Dāwūd 5082 / Tirmidhī 3575) */
    const findQ = () => A.items('salah', 'fajr').filter((x) => x.id === 'ikhlas' || x.id === 'falaq' || x.id === 'nas'),
      wasQ = A.S.prefs.salahQuls;
    A.S.prefs.salahQuls = 1;
    ok(
      findQ().length === 3 && findQ().every((x) => x.target === 1 && x.refs.some((r) => /abudawud:1523/.test(r.u))),
      'after-ṣalāh three Quls default to 1× with Abū Dāwūd 1523'
    );
    A.S.prefs.salahQuls = 3;
    ok(
      findQ().every(
        (x) =>
          x.target === 3 &&
          x.refs.some((r) => /abudawud:5082/.test(r.u)) &&
          x.refs.some((r) => /tirmidhi:3575/.test(r.u))
      ),
      'after Fajr the three Quls are three by choice, with the narrations of morning and evening'
    );
    ok(
      A.PRAYERS.every((pr) =>
        A.items('salah', pr)
          .filter((x) => /^(ikhlas|falaq|nas)$/.test(x.id))
          .every((x) => x.target === (pr === 'fajr' || pr === 'maghrib' ? 3 : 1))
      ),
      'three only after Fajr and Maghrib, once after the other prayers'
    );
    {
      /* done at one, then three is chosen: what was finished stays finished, here and on the ring */
      const d = A.today(),
        kept = JSON.stringify([A.S.counts, A.S.done]);
      A.S.prefs.salahQuls = 1;
      A.items('salah', 'fajr').forEach((x) => A.setCnt(d, 'salah-fajr', x.id, x.target || 1));
      A.S.prefs.salahQuls = 3;
      A.setCnt(d, 'salah-fajr', 'kursi', 2);
      ok(
        A.progress(d, 'salah', 'fajr').complete && A.S.done[d + '|salah-fajr'] && A.firstOpen(d, 'salah', 'fajr') === 0,
        'choosing three does not reopen a session finished at one'
      );
      A.setCnt(d, 'salah-fajr', 'kursi', 0);
      ok(!A.progress(d, 'salah', 'fajr').complete, 'taking a count away does');
      [A.S.counts, A.S.done] = JSON.parse(kept);
    }
    A.S.prefs.salahQuls = wasQ;
    const msHtml = A.print.sheets('salah');
    ok(
      msHtml.includes('×1 · Fajr &amp; Maghrib ×3') &&
        msHtml.includes('1523') &&
        msHtml.includes('5082') &&
        msHtml.includes('3575'),
      'masjid after-ṣalāh printable shows ×1, and ×3 after Fajr and Maghrib, with both verified narrations'
    );

    /* Shareable Reminder of the Day for verified high-reward small deeds */
    const todayHtml = visit(env, '#/');
    ok(
      todayHtml.includes('rem-card') && todayHtml.includes('Reminder of the day'),
      'Today renders Reminder of the day card'
    );
    [
      'deed-dhikr_jihad',
      'deed-parents_jihad',
      'deed-parents_mother',
      'deed-kinship',
      'deed-charity_forgive',
      'deed-jamaah'
    ].forEach((cid) => {
      const card = A.cardFor(cid, '2026-12-29');
      ok(card && card.arabic && card.text().length > 30, 'shareable deed card builds verbatim text: ' + cid);
    });
    const deedsHtml = visit(env, '#/deeds');
    ok(
      deedsHtml.includes('rem-card') && deedsHtml.includes('sh-mk'),
      'Small deeds page renders reminder card and per-deed share buttons'
    );

    /* Sisters' Fiqh (#/women): all 5 sections + female prominence on Today & Ṣalāh */
    const wasGen = A.S.profile.gender;
    A.S.profile.gender = 'm';
    ok(!visit(env, '#/').includes('#/women'), 'Today stays uncluttered for brothers');
    A.S.profile.gender = 'f';
    ok(visit(env, '#/').includes('#/women'), 'Today shows Sisters’ fiqh prominently for female profiles');
    ok(visit(env, '#/salah').includes('#/women/salah'), 'Ṣalāh shows Sisters’ fiqh prominently for female profiles');
    ['salah', 'siyam', 'purity', 'ramadan'].forEach((sec) => {
      const wh = visit(env, '#/women/' + sec),
        rows = [...env.w.document.querySelectorAll('#app .w-pt')],
        bare = rows.filter((b) => {
          b.click();
          const s = env.w.document.querySelector('.sheet:not(.out)');
          return !s || !s.querySelector('a[href^="https://sunnah.com/"]') || /undefined/.test(s.innerHTML);
        });
      A.closeSheets();
      ok(
        wh.includes('data-href="#/women/' + sec + '" aria-pressed="true"') &&
          rows.length >= 4 &&
          !bare.length &&
          !/undefined/.test(wh),
        'Sisters’ fiqh opens on the section in its address, each ruling with its narration: ' + sec
      );
    });
    ok(visit(env, '#/women/dress').includes('gd-seg'), 'an older link to dress opens its own page');
    A.S.profile.gender = wasGen;
  }
  {
    /* the weekly copy: only when asked for, once a week, and what it writes is a backup that reads back */
    const A = env.w.A,
      call = A.N.call,
      can = A.canKeepCopy,
      on = A.S.profile.onboarded,
      kept = [];
    A.canKeepCopy = () => true;
    A.N.call = (f, name, text) => (f === 'keepCopy' ? kept.push([name, text]) > 0 : undefined);
    A.S.profile.onboarded = true;
    A.S.prefs.autoCopy = false;
    ok(A.keepCopy() === false && !kept.length, 'no copy is written unasked');
    A.S.prefs.autoCopy = true;
    ok(A.keepCopy() === true && A.keepCopy() === false && kept.length === 1, 'one copy a week');
    let read = true;
    try {
      A.readBackup(kept[0][1]);
    } catch (e) {
      read = false;
    }
    ok(read && /^adhkar-backup-\d{4}-\d\d-\d\d\.json$/.test(kept[0][0]), 'the copy is a backup that can be restored');
    A.S.hints.autoCopyAt -= 8 * 864e5;
    ok(A.keepCopy() === true && kept.length === 2, 'and another when the week is out');
    A.S.prefs.autoCopy = false;
    A.S.profile.onboarded = on;
    delete A.S.hints.autoCopyAt;
    A.N.call = call;
    A.canKeepCopy = can;
  }
  env.w.close();
}
{
  const env = boot('2026-11-24T12:00:00Z', settled),
    w = env.w,
    A = w.A;
  visit(env, '#/');
  A.nudgeNow();
  const isl = w.document.querySelector('.dnudge');
  ok(
    !!isl.querySelector('.dn-go') && !!isl.querySelector('.dn-x'),
    'the on-screen dhikr shows the Tracker and dismiss at once, with no extra tap'
  );
  const button = w.document.querySelector('.dn-main');
  const before = A.S.tasbih.total;
  if (button) {
    button.click();
    button.click();
  }
  ok(!!button && A.S.tasbih.total === before + 2, 'each tap on the on-screen dhikr counts one more');
  ok(
    isl.classList.contains('counting') && isl.querySelector('.dn-action').textContent.indexOf('2') === 0,
    'the on-screen dhikr shows how many it has counted'
  );
  for (let i = 0; i < 40; i++) button.click();
  ok(A.S.tasbih.total === before + 33, 'the on-screen dhikr stops at a set of 33');
  ok(
    button.getAttribute('aria-disabled') === 'true' && isl.classList.contains('done'),
    'a finished set announces it cannot be counted again'
  );
  ok(typeof A.islandDress === 'function', 'the island over other apps can be given the app’s dress');
  A.hideNudge();
  w.__native.onInsets(24, 12, 47, 8);
  const inset = w.document.documentElement.style;
  ok(
    inset.getPropertyValue('--sal') === '47px' && inset.getPropertyValue('--sar') === '8px',
    'the mobile nudge receives both cutout insets'
  );
  w.__native.onCutout(300, 20);
  ok(
    inset.getPropertyValue('--cut-x') === '300px' && inset.getPropertyValue('--cut-y') === '20px',
    'the island learns where the camera is'
  );
  w.__native.onCutout(-1, -1);
  ok(!inset.getPropertyValue('--cut-x'), 'without a camera cutout the island centres itself');
  A.nudgeNow();
  const nudge = [...w.document.querySelectorAll('.dnudge')].at(-1);
  nudge.querySelector('.dn-x').click();
  nudge.querySelector('.dn-main').click();
  ok(nudge.inert && A.S.tasbih.total === before + 33, 'a dismissed nudge stops accepting count input');
  Object.defineProperty(w.navigator, 'maxTouchPoints', { value: 5, configurable: true });
  A.S.prefs.nudge.auto = false;
  A.nudgeNow();
  const paced = [...w.document.querySelectorAll('.dnudge')].at(-1);
  if (paced.classList.contains('dn-island')) {
    const t0 = A.S.tasbih.total;
    ok(/Tap to count/.test(paced.querySelector('.dn-tr').textContent), 'in tap-only mode the island asks for a tap');
    paced.querySelector('.dn-go').click();
    paced.querySelector('.dn-main').click();
    ok(
      !paced.classList.contains('pacing') && A.S.tasbih.total === t0 + 2,
      'in tap-only mode each tap, on the ring or the words, counts one'
    );
    ok(!paced.classList.contains('waiting'), 'the prompt leaves at the first tap');
  } else ok(false, 'the smoke page shows the island');
  A.hideNudge();
  A.S.prefs.nudge.auto = true;
  const settleShow = () => {
    A.nudgeNow();
    return [...w.document.querySelectorAll('.dnudge')].at(-1);
  };
  const auto = settleShow();
  const initial = A.S.tasbih.total;
  ok(
    auto.classList.contains('waiting') &&
      !auto.classList.contains('pacing') &&
      /Tap to begin/.test(auto.querySelector('.dn-tr').textContent),
    'the island waits and asks: nothing counts before the first tap'
  );
  auto.querySelector('.dn-main').click();
  ok(
    auto.classList.contains('pacing') && !auto.classList.contains('waiting') && A.S.tasbih.total === initial,
    'the first tap begins the round'
  );
  auto.querySelector('.dn-main').click();
  ok(auto.classList.contains('paused') && A.S.tasbih.total === initial, 'the next tap pauses at zero');
  auto.querySelector('.dn-go').click();
  ok(!auto.classList.contains('paused') && A.S.tasbih.total === initial, 'ring resumes without a credit');
  A.hideNudge();
  A.S.prefs.nudge.auto = false;
  const manual = settleShow();
  ok(!manual.classList.contains('pacing'), 'with “Count for me” off it waits for a tap');
  A.hideNudge();
  A.S.prefs.nudge.auto = true;
  Object.defineProperty(w.navigator, 'maxTouchPoints', { value: 0, configurable: true });
  for (const route of ['#/kahf', '#/q/293', '#/counting', '#/purity/wudu']) {
    visit(env, route);
    const count = w.document.querySelectorAll('.dnudge').length;
    A.nudgeNow();
    ok(w.document.querySelectorAll('.dnudge').length === count, 'dhikr avoids ' + route);
  }
  for (const [kind, max] of [
    ['wudu', 7],
    ['ghusl', 6]
  ]) {
    visit(env, '#/purity/' + kind);
    const doc = w.document;
    ok(doc.querySelectorAll('.pu [data-a="pu-to"]').length === max, kind + ' opens with every step to jump to');
    ok(doc.querySelectorAll('.pu-evidence li').length >= 4, kind + ' includes offline source summaries');
    ok(
      doc.querySelector('.pu-k[aria-pressed="true"]').dataset.k === kind &&
        doc.querySelectorAll('#puP i').length === max,
      kind + ' marks its own lesson and has a progress bar per step'
    );
    for (let i = 1; i <= max; i++) {
      visit(env, '#/purity/' + kind + '/' + i);
      const art = doc.querySelector('.pu .lp-fig.on').getAttribute('src');
      const filled = [...doc.querySelectorAll('#puP b')].filter((b) => /scaleX\(1\)/.test(b.style.transform)).length;
      ok(fs.existsSync(path.join(WEB, art)) && filled === i, kind + ' step ' + i + ' has its art and progress');
    }
    visit(env, '#/purity/' + kind + '/' + (max + 1));
    ok(!!doc.querySelector('.pu .lp-done'), kind + ' has a completion view');
  }
  /* a washing step counts its three washes, and Next stands out once they are done */
  visit(env, '#/purity/wudu/3');
  {
    const doc = w.document,
      drops = () =>
        doc.querySelectorAll('.pu .lp-fig, .pu [data-a="pu-wash"]').length &&
        doc.querySelectorAll('.pu [data-a="pu-wash"]');
    ok(drops().length > 0, 'a washing step has its counter');
    const key = () => drops()[0].getAttribute('aria-label') + drops()[0].outerHTML;
    const was = key();
    A.acts['pu-wash'](drops()[0]);
    ok(key() !== was, 'a touch counts a wash');
  }
  /* choosing a masjid is kept, and "your country" follows the place again */
  {
    const was = A.S.prefs.masjid;
    A.S.prefs.masjid = 'ottoman';
    ok(
      A.land.id() === 'ottoman' && A.land.pic('masjid-noon') === 'ottoman/masjid-noon',
      'a chosen masjid is the one shown'
    );
    A.S.prefs.masjid = 'auto';
    ok(A.land.id() === A.land.local(), 'the masjid follows the country again');
    A.S.prefs.masjid = was;
  }
  /* the dock steps through, and the other lesson slides in place from the opening page */
  visit(env, '#/purity/wudu');
  A.acts['pu-next']();
  ok(/Step 1 of 7/.test(w.document.getElementById('puR').textContent), 'Begin moves to the first step');
  A.acts['pu-prev']();
  A.acts['pu-kind'](w.document.querySelector('.pu-k[data-k="ghusl"]'));
  ok(
    w.document.getElementById('puT').textContent === 'Ghusl' && w.document.querySelectorAll('#puP i').length === 6,
    'choosing ghusl switches the lesson in place'
  );
  /* with no name set, the greeting and the profile are Arabic too */
  {
    const was = A.S.profile.name;
    A.S.profile.name = '';
    A.S.prefs.lang = 'ar';
    ok(
      !/Welcome/.test(visit(env, '#/')) && !/Your profile/.test(visit(env, '#/profile')),
      'Arabic has no English headings'
    );
    A.S.profile.name = was;
  }
  A.S.prefs.lang = 'ar';
  visit(env, '#/purity/ghusl/4');
  ok(
    w.document.querySelector('.pu .lp-name h2').textContent === 'أوصل الماء إلى أصول الشعر',
    'purification steps are available in Arabic'
  );
}

/* seasonal content follows the calendar */
const out = boot('2026-11-02T09:00:00Z', settled);
const today = visit(out, '#/');
ok(!/Ramaḍān Mubārak/.test(today), 'no Ramaḍān greeting outside Ramaḍān');
ok(out.w.document.documentElement.dataset.season !== 'ramadan', 'no Ramaḍān season outside Ramaḍān');
const ram = boot('2027-02-20T09:00:00Z', settled);
const rt = visit(ram, '#/');
ok(ram.w.A.hijri(ram.w.A.today()).m === 9, 'fixture date is in Ramaḍān');
ok(/Ramaḍān Mubārak/.test(rt), 'Ramaḍān greeting in Ramaḍān');

/* the ṣalāh guide: every prayer has the right shape */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A;
  const shape = (p, o) => {
    const s = A.salahPlan(Object.assign({ p, imam: false, short: false, g: 'm' }, o || {}));
    return {
      s,
      rak: Math.max(...s.map((x) => x.r)),
      t1: s.filter((x) => x.k === 'tash').length,
      fin: s.filter((x) => x.k === 'final').length,
      ruku: s.filter((x) => x.k === 'ruku').length,
      sujud: s.filter((x) => x.k === 'sujud').length
    };
  };
  [
    ['fajr', 2, 0],
    ['dhuhr', 4, 1],
    ['asr', 4, 1],
    ['maghrib', 3, 1],
    ['isha', 4, 1],
    ['witr', 1, 0],
    ['nafl', 2, 0],
    ['jumuah', 2, 0]
  ].forEach(([p, n, t1]) => {
    const x = shape(p);
    ok(
      x.rak === n && x.ruku === n && x.sujud === 2 * n && x.t1 === t1 && x.fin === 1,
      p + ': ' + n + ' rakʿahs, ' + t1 + ' first tashahhud, one final'
    );
  });
  ok(
    shape('dhuhr', { short: true }).rak === 2 &&
      shape('maghrib', { short: true }).rak === 3 &&
      shape('fajr', { short: true }).rak === 2,
    'travel shortens only the four-rakʿah prayers'
  );
  const f = shape('fajr').s,
    d = shape('dhuhr').s;
  ok(
    f.filter((x) => x.k === 'stand').every((x) => x.voice === 'aloud') &&
      d.filter((x) => x.k === 'stand').every((x) => x.voice === 'quiet'),
    'recitation aloud in Fajr, quiet in Dhuhr'
  );
  ok(
    shape('isha')
      .s.filter((x) => x.k === 'stand')
      .map((x) => x.voice)
      .join() === 'aloud,aloud,quiet,quiet',
    'ʿIshāʾ: aloud in the first two rakʿahs only'
  );
  ok(
    shape('maghrib', { imam: true })
      .s.filter((x) => x.k === 'rise')
      .every((x) => x.say.length === 1 && x.say[0][0] === 'p-rabbana'),
    'behind an imam, only Rabbanā wa lakal-ḥamd on rising'
  );
  ok(
    shape('dhuhr')
      .s.find((x) => x.k === 'final')
      .acts.some((a) => /tawarruk/.test(a[1])) &&
      shape('fajr')
        .s.find((x) => x.k === 'final')
        .acts.every((a) => !/tawarruk/.test(a[1])),
    'tawarruk only in prayers with two tashahhuds'
  );
  const ids = new Set();
  [].concat(...['fajr', 'dhuhr', 'maghrib', 'witr'].map((p) => shape(p).s)).forEach((x) =>
    (x.say || []).forEach((y) => {
      ids.add(y[0]);
      (y[2] || []).forEach((z) => ids.add(z));
    })
  );
  ok(
    [...ids].every((id) => (id === 'say:taslim' ? !!env.w.HADITH['say:taslim'] : !!env.w.DATA.items[id])),
    'every word in the guide comes from the verified data'
  );
  const keys = new Set();
  []
    .concat(...['fajr', 'dhuhr', 'maghrib'].map((p) => shape(p, { imam: true }).s))
    .forEach((x) => (x.acts || []).forEach((a) => a[2] && keys.add(a[2])));
  ok(
    [...keys].every((k) => !!env.w.HADITH[k]),
    'every evidence link has its verbatim hadith'
  );
  /* the player walks from the takbīr to the salām */
  visit(env, '#/learn');
  const p = visit(env, '#/learn/maghrib');
  ok(/Opening takbīr/.test(p), 'player opens on the opening takbīr');
  const steps = shape('maghrib').s.length;
  for (let i = 0; i < steps; i++) A.acts['lp-next']();
  ok(
    /Maghrib is complete/.test(env.w.document.getElementById('lpB').innerHTML) && A.S.learn.done.maghrib,
    'player reaches the end and remembers it'
  );
  ok(!env.errors.length, 'guide runs without errors ' + env.errors.join(' | '));
}

/* a damaged backup or store can not break the app */
{
  const bad = JSON.parse(JSON.stringify(settled));
  bad.profile = null;
  bad.saved = {};
  bad.loc = 'Paris';
  bad.prefs.nudge = null;
  bad.tasbih.log = 'x';
  bad.calc.adj = [];
  const env = boot('2026-11-02T09:00:00Z', bad),
    S = env.w.A.S;
  ok(
    S.profile &&
      typeof S.profile.name === 'string' &&
      Array.isArray(S.saved) &&
      S.loc === null &&
      S.prefs.nudge &&
      Array.isArray(S.tasbih.log) &&
      !Array.isArray(S.calc.adj),
    'merge keeps only values of the right shape'
  );
  env.w.A.S.profile.onboarded = true;
  visit(env, '#/');
  visit(env, '#/salah');
  ok(!env.errors.length, 'boots cleanly from a damaged store ' + env.errors.join(' | '));
}

/* high latitude with no adjustment: times stay real numbers, pages open */
{
  const st = JSON.parse(JSON.stringify(settled));
  st.loc = { name: 'London', lat: 51.5074, lng: -0.1278, tz: 'Europe/London', cc: 'GB' };
  st.calc.highLat = 'none';
  st.calc.auto = false;
  const env = boot('2026-06-21T12:00:00Z', st),
    A = env.w.A,
    t = A.pday(A.today());
  ok(isFinite(t.fajr) && isFinite(t.isha), 'high latitudes: fajr and ʿishāʾ always have a time');
  ['#/', '#/salah', '#/night'].forEach((h) => visit(env, h));
  ok(
    !env.errors.length && !/could not open/.test(env.w.document.body.innerHTML),
    'high latitudes: pages open ' + env.errors.join(' | ')
  );
}

/* search: phrases, exclusions, Arabic without ḥarakāt, app pages and settings */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A;
  visit(env, '#/');
  const top = (q) => {
    const r = A.searchAll(q).list;
    return r.length ? r[0].d : null;
  };
  ok(
    A.searchAll('"seek refuge"').list.every((x) => x.d.f.some((f) => f.n.indexOf('seek refuge') >= 0)),
    'an exact phrase matches only that phrase'
  );
  ok(
    A.searchAll('sleep -quran').list.every((x) => !x.d.f.some((f) => f.n.indexOf('quran') >= 0)),
    'an excluded word leaves those results out'
  );
  ok(top('رب اغفر') && top('رب اغفر').k === 'dhikr', 'Arabic without ḥarakāt finds the dhikr');
  ok(top('qibla') && top('qibla').t === 'Qibla', 'a page is found by name');
  ok(
    top('tashahud') && A.searchAll('tashahud').list.some((x) => x.d.t === 'At-Taḥiyyāt'),
    'a near spelling still matches'
  );
  ok(
    A.searchAll('adhan sound').list.some((x) => x.d.t === 'Adhān at prayer time'),
    'settings are searchable'
  );
  ok(!A.searchAll('zzqqxx').list.length, 'nonsense finds nothing');
  ok(
    ['anxiety', 'worry', 'anger'].every((q) =>
      A.searchAll(q).list.some((x) => x.d.k === 'dhikr' && /h-/.test(x.d.it.uid))
    ),
    'feelings find the duʿāʾs for worry, distress and anger'
  );
  const html = visit(env, '#/search');
  ok(/Exact phrase/.test(html), 'search opens with its tips');
  ok(!env.errors.length, 'search runs without errors ' + env.errors.join(' | '));
}

/* main tabs stay alive: coming back reuses the page unless something was saved, and returns to where you were */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A,
    S = A.S,
    doc = env.w.document,
    go = (h) => {
      env.w.location.hash = h;
      A.render();
    };
  go('#/');
  const first = doc.querySelector('#app .view');
  first.setAttribute('data-probe', '1');
  go('#/adhkar');
  ok(!doc.querySelector('[data-probe]') && A.keptTabs().indexOf('today/') >= 0, 'leaving a main tab keeps its page');
  go('#/');
  ok(doc.querySelector('#app .view') === first, 'coming back reuses the same page');
  go('#/adhkar');
  S.profile.name = 'Probe';
  A.save();
  go('#/');
  ok(
    doc.querySelector('#app .view') !== first && /Probe/.test(doc.querySelector('#app').textContent),
    'a saved change rebuilds the page'
  );
  ok(
    !!doc.querySelector('.desk-row .nk[href="#/notebook"]') &&
      doc.querySelectorAll('.desk-row .qa > *').length === 4 &&
      [...doc.querySelectorAll('.desk-row .qa small')].every((s) => s.textContent) &&
      !doc.querySelector('.desk-row a[href="#/tracker"], .desk-row a[href="#/qibla"]'),
    'Today has the notebook and four shortcuts, none of them already on the page or in the bar'
  );
  const art = () => doc.querySelector('.nk img').dataset.want || doc.querySelector('.nk img').getAttribute('src');
  S.prefs.theme = 'light';
  A.dress();
  const day = art();
  S.prefs.accent = 'sapphire';
  A.dress();
  const blue = art();
  S.prefs.theme = 'dark';
  A.dress();
  ok(
    /desk\/(bright|glow)-/.test(day) &&
      /desk\/(bright|glow)-indigo/.test(blue) &&
      /desk\/(dawn|day|sunset|night)-indigo/.test(art()),
    'the notebook follows theme and accent without leaving the page'
  );
  S.prefs.accent = 'gold';
  go('#/tracker');
  const t1 = doc.querySelector('#app .view');
  go('#/salah');
  go('#/tracker');
  ok(doc.querySelector('#app .view') === t1, 'an idle Tracker is reused');
  for (const state of ['running', 'paused', 'ask']) {
    const active = doc.querySelector('#app .view');
    active.querySelector('.trk-pace .pace').classList.add(state);
    go('#/salah');
    go('#/tracker');
    ok(doc.querySelector('#app .view') !== active, 'never reuse a ' + state + ' Tracker');
  }
  go('#/salah');
  go('#/qibla');
  go('#/salah');
  ok(
    !!doc.querySelector('#app .view') && !env.errors.length,
    'kept tabs survive a visit to a sub-page ' + env.errors.join(' | ')
  );
  A.rerender();
  ok(A.keptTabs().indexOf('salah/') < 0, 'the page on screen is not also held as a kept copy');
  doc.documentElement.classList.add('rest');
  go('#/');
  ok(!doc.documentElement.classList.contains('rest'), 'ambient motion wakes when a page appears');
}

/* the first week: no walls of noughts; empty rows carry no dead buttons; the timetable keeps its headings */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A,
    S = A.S,
    doc = env.w.document;
  S.counts = {};
  S.tasbih.total = 0;
  S.tasbih.days = {};
  S.prayed = {};
  S.done = {};
  visit(env, '#/profile');
  ok(
    !!doc.querySelector('.first-week') && !doc.querySelector('.stat .v'),
    'a new profile shows one welcome card instead of zero tiles'
  );
  S.prayed[A.today()] = { fajr: Date.now() };
  visit(env, '#/profile');
  ok(
    !doc.querySelector('.first-week') && doc.querySelectorAll('.stat.zero .hint').length > 0,
    'once something is logged, zero figures say how they begin'
  );
  visit(env, '#/');
  ok(
    !/\b0 day streak/.test(doc.querySelector('.sky .meta, .meta').textContent),
    'Today does not report a streak of nothing'
  );
  S.qada = { fajr: 2, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, made: 0 };
  visit(env, '#/qada');
  ok(doc.querySelectorAll('[data-a="qd-pray"]').length === 1, 'only a prayer that is owed offers "Prayed"');
  visit(env, '#/month');
  ok(!!doc.querySelector('.mt-card thead th'), 'the timetable has a heading row to keep in view');
}

/* second wave: one lead on Today, a predictable tab highlight, grouped times, folded hadith, even rows */
{
  const env = boot('2026-11-02T13:30:00Z', settled),
    A = env.w.A,
    S = A.S,
    doc = env.w.document;
  visit(env, '#/');
  ok(!!doc.querySelector('.focus'), 'Today always leads with what is due now or what opens next');
  visit(env, '#/salah');
  visit(env, '#/journal');
  ok(
    doc.querySelector('#nav a[aria-current]').getAttribute('data-tab') === 'salah',
    'a sub-page keeps the tab you came from lit'
  );
  visit(env, '#/');
  visit(env, '#/journal');
  ok(
    doc.querySelector('#nav a[aria-current]').getAttribute('data-tab') === 'today',
    'the same sub-page reached from Today lights Today'
  );
  visit(env, '#/answered');
  const titles = [...doc.querySelectorAll('.ans-folds summary b')].map((e) => e.textContent);
  ok(
    ['newyear', 'ashura', 'safar', 'mawlid', 'rajab', 'isra', 'nisf', 'doubt'].every((id) => {
      const b = doc.createElement('button');
      b.dataset.id = id;
      A.acts['day-truth'](b);
      const s = [...doc.querySelectorAll('.sheet')].pop();
      const good =
        s.querySelectorAll('.dt-p').length === 3 &&
        s.querySelector('.hd-en,.hd-ar') &&
        s.querySelector('.refs a') &&
        s.querySelector('[data-a="day-share"]');
      A.closeSheets();
      return !!good;
    }),
    'each day people add to says what is established, what was added and what to do, with its sources'
  );
  ok(titles.length > 0 && new Set(titles).size === titles.length, 'each kind of answered time is listed once');
  visit(env, '#/deeds');
  ok(
    doc.querySelectorAll('.deed-r').length > 5 && doc.querySelectorAll('details.more').length > 5,
    'each deed shows its reward in a line, with the hadith folded'
  );
  ok(
    [...doc.querySelectorAll('.deed')].every((e) => e.querySelector('.chk') && !e.querySelector('.deed-d[open]')) &&
      doc.querySelectorAll('.deed-go').length > 5,
    'a deed is one row: its tick, its reward, the way to do it'
  );
  ok(
    /matches\('[^']*\.sky,/.test(fs.readFileSync(path.join(__dirname, '../web/js/ui.js'), 'utf8')),
    'the sky drawn sideways never turns the page, wherever it is held'
  );
  visit(env, '#/adhkar');
  const rows = [...doc.querySelectorAll('.coll')];
  ok(
    rows.length > 3 && rows.every((r) => r.lastElementChild.classList.contains('faint')),
    'every collection row ends the same way'
  );
  visit(env, '#/ramadan');
  ok(
    !/Mubārak/.test(doc.querySelector('h1').textContent) || A.ramadanInfo().on,
    'Ramaḍān is greeted with Mubārak only once it begins'
  );
}

/* back stays inside the app except on Today; the gesture preview never leaves a page displaced */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A,
    doc = env.w.document,
    calls = [];
  const call = A.N.call;
  A.N.call = function (fn, v) {
    if (fn === 'setCanBack') calls.push(v);
    return call.apply(this, arguments);
  };
  visit(env, '#/salah');
  visit(env, '#/');
  const before = calls.length;
  visit(env, '#/qibla');
  ok(
    calls[calls.length - 1] === true && calls.length > before,
    'leaving Today tells Android that back stays in the app'
  );
  visit(env, '#/');
  ok(calls[calls.length - 1] === false, 'on Today, back is left to Android');
  const sh = A.sheet('Test', '<p>x</p>');
  ok(calls[calls.length - 1] === true, 'an open sheet takes the back gesture');
  sh.close(true);
  ok(calls[calls.length - 1] === false, 'closing it hands back to Android');
  visit(env, '#/salah');
  const v = doc.querySelector('#app .view');
  env.w.__native.onBackStart(0);
  env.w.__native.onBackProgress(0.6);
  ok(/scale/.test(v.style.transform), 'the page leans away while the gesture is held');
  env.w.__native.onBackCancel();
  ok(v.style.transform === '', 'cancelling the gesture puts the page back');
  A.N.call = call;
}

/* the card that opens a collection is found on the way in, and found again on the way back */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A,
    doc = env.w.document;
  visit(env, '#/adhkar');
  ok(!!doc.querySelector('.view a[href="#/c/morning"]'), 'the Adhkār page has a card for each collection to grow from');
  visit(env, '#/c/morning');
  ok(!!doc.querySelector('.view .chead'), 'each collection has a header for the card to grow into');
}

/* accessibility: nothing tappable is a bare div; every control has a name a screen reader can say */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    doc = env.w.document;
  const routes = [
    '#/',
    '#/adhkar',
    '#/tracker',
    '#/salah',
    '#/profile',
    '#/c/morning',
    '#/learn',
    '#/journal',
    '#/answered',
    '#/deeds',
    '#/calendar',
    '#/qibla',
    '#/night',
    '#/duha',
    '#/qada',
    '#/insights',
    '#/settings/appearance'
  ];
  const bad = [];
  routes.forEach((h) => {
    visit(env, h);
    doc.querySelectorAll('#app div[data-a]:not([role="button"])').forEach((e) => bad.push(h + ' ' + e.className));
  });
  ok(!bad.length, 'every tappable element is a button or says it is one ' + bad.join(' | '));
  ok(
    !doc.getElementById('app').hasAttribute('tabindex'),
    'the page is not one focusable block (TalkBack would read it as a single item)'
  );
  visit(env, '#/tracker');
  const pb = doc.querySelector('.trk-pace .pace');
  env.w.A.acts['pace-tap'](pb);
  let t0 = env.w.Date.now();
  while (env.w.Date.now() - t0 < 300) {}
  env.w.A.acts['pace-tap'](pb);
  ok(/2/.test(pb.querySelector('[data-say]').textContent), 'the counting circle tells a screen reader each count');
  env.w.A.pace.stop();
  visit(env, '#/learn/fajr');
  ok(
    doc.getElementById('nav').getAttribute('aria-hidden') === 'true',
    'a hidden bottom bar is hidden from screen readers too'
  );
  visit(env, '#/');
  const sh = env.w.A.sheet('Test', '<p>x</p>');
  ok(
    doc.getElementById('app').getAttribute('aria-hidden') === 'true',
    'behind a sheet, the page cannot be reached by a screen reader'
  );
  env.w.A.syncLayers(true);
  ok(doc.getElementById('app').inert === true, 'nor, once it has come up, by the keyboard');
  sh.close(true);
  ok(!doc.getElementById('app').inert, 'and comes back when it closes');
}

/* every message the app can show has its Arabic */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A;
  A.S.prefs.lang = 'ar';
  const all = new Set();
  for (const f of fs.readdirSync(path.join(WEB, 'js'))) {
    const s = fs.readFileSync(path.join(WEB, 'js', f), 'utf8');
    for (const m of s.matchAll(/A\.toast\('((?:[^'\\]|\\.)+)'\s*[,)]/g)) all.add(m[1]);
  }
  const miss = [...all].filter((t) => !A.toAr(t));
  ok(all.size > 20 && !miss.length, 'every message has Arabic ' + miss.join(' | '));
}

/* counting on the fingers: the pace never counts for you; your confirmation records the whole count */
{
  const env = boot('2026-11-02T07:30:00Z', settled),
    A = env.w.A,
    S = A.S,
    doc = env.w.document;
  ok(S.prefs.count === 'fingers' && !A.acts['count-mode'], 'counting is on the fingers, with no other choice');
  const kursi = env.w.DATA.items.kursi,
    sub = env.w.DATA.items['t-subhan'];
  ok(
    A.pace.rep(kursi) > A.pace.rep(sub) && A.pace.rep(sub) >= 650 && A.pace.rep(kursi) < 60000,
    'each recitation is paced by its own length'
  );
  S.prefs.pace = 'calm';
  const calm = A.pace.rep(kursi);
  S.prefs.pace = 'brisk';
  ok(calm > A.pace.rep(kursi), 'a calmer pace takes longer');
  S.prefs.pace = 'steady';
  visit(env, '#/r/morning/0');
  const items = A.items('morning'),
    it0 = items[0],
    pb = doc.querySelector('#rdD .pace');
  ok(!!pb && !doc.querySelector('#rdD .counter:not(.pace)'), 'the reader shows the pace circle, not a tap counter');
  A.acts['pace-tap'](pb);
  ok(pb.dataset.state === 'run' && A.cnt(A.today(), 'morning', it0.id) === 0, 'starting the pace counts nothing');
  /* a tap moves on a count: tap through every count and it asks to confirm */
  for (let i = 0; i < (it0.target || 1); i++) A.acts['pace-tap'](pb);
  ok(
    pb.dataset.state === 'confirm' && A.cnt(A.today(), 'morning', it0.id) === 0,
    'each tap moves on a count; the last one asks to confirm'
  );
  A.acts['pace-tap'](pb);
  ok(A.cnt(A.today(), 'morning', it0.id) === (it0.target || 1), 'confirming records the full count');
  /* a repeated dhikr: taps quicker than the pace teach it your speed */
  const thrice = items.find((x) => x.target === 3),
    ti = items.indexOf(thrice);
  if (thrice) {
    visit(env, '#/r/morning/' + ti);
    const b2 = doc.querySelector('#rdD .pace');
    A.acts['pace-tap'](b2);
    const t0 = env.w.Date.now();
    while (env.w.Date.now() - t0 < 320) {}
    A.acts['pace-tap'](b2);
    const t1 = env.w.Date.now();
    while (env.w.Date.now() - t1 < 320) {}
    A.acts['pace-tap'](b2);
    A.acts['pace-tap'](b2);
    A.acts['pace-tap'](b2);
    ok(
      S.paceMs[thrice.uid] > 0 && S.paceMs[thrice.uid] < A.pace.rep({ lt: thrice.lt, ar: thrice.ar }) + 1,
      'your own pace is learnt for that dhikr'
    );
  }
  /* tapping quickens the pace; after a pause it resumes at the normal pace */
  {
    visit(env, '#/tracker');
    const b3 = doc.querySelector('.trk-pace .pace');
    A.acts['pace-tap'](b3);
    const sp0 = A.pace.speed();
    let t2 = env.w.Date.now();
    while (env.w.Date.now() - t2 < 300) {}
    A.acts['pace-tap'](b3);
    const quick = A.pace.speed().ms;
    A.pace.hold(b3);
    ok(b3.dataset.state === 'paused', 'a hold pauses');
    A.pace.hold(b3);
    ok(
      b3.dataset.state === 'run' && quick < sp0.base && A.pace.speed().ms === sp0.base,
      'resuming returns to the normal pace'
    );
    A.pace.stop();
  }
  /* the counting tour: each step waits for you */
  {
    visit(env, '#/counting');
    const ct = doc.querySelector('.ct');
    ok(!!ct && ct.dataset.k === 'hand', 'the counting tour opens on the right hand');
    ct.querySelector('[data-ct-go]').click();
    const tb = ct.querySelector('.ct-circ .pace');
    A.acts['pace-tap'](tb);
    ok(tb.dataset.state === 'run', 'the tour uses the real circle');
    let t3 = env.w.Date.now();
    while (env.w.Date.now() - t3 < 300) {}
    A.acts['pace-tap'](tb);
    t3 = env.w.Date.now();
    while (env.w.Date.now() - t3 < 300) {}
    A.acts['pace-tap'](tb);
    ok(A.pace.speed().ms < 1700, 'tapping in the tour quickens it');
    A.pace.hold(tb);
    A.pace.hold(tb);
    ok(A.pace.speed().ms === 1700, 'and a pause brings it back to normal');
    A.pace.stop();
  }
  ok(!env.errors.length, 'finger counting runs without errors ' + env.errors.join(' | '));
}

/* the Tracker: each phrase has its own Sunnah number; the day total is only a figure */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A,
    S = A.S,
    doc = env.w.document;
  S.tasbih.cur = 'astaghfirullah';
  S.tasbih.target = 100;
  visit(env, '#/tracker');
  ok(
    /100/.test(doc.querySelector('.trk-sn').textContent) && !!doc.querySelector('[data-a="trk-why"]'),
    'istighfār shows its Sunnah number and evidence'
  );
  const pb = doc.querySelector('.trk-pace .pace');
  pb.dataset.state = 'confirm';
  A.acts['pace-tap'](pb);
  ok(
    (S.tasbih.pd[A.today()] || {}).astaghfirullah === 100 && S.tasbih.days[A.today()] >= 100,
    'a confirmed round is logged to that phrase and the day'
  );
  visit(env, '#/tracker');
  ok(
    !!doc.querySelector('.trk-goal.met[data-id="astaghfirullah"]') &&
      !doc.querySelector('.trk-goal.met[data-id="subhanallah"]'),
    'each Sunnah count is met on its own'
  );
  S.tasbih.cur = 'hawqala';
  visit(env, '#/tracker');
  ok(/No set number/.test(doc.querySelector('.trk-sn').textContent), 'a phrase without a Sunnah number has no goal');
  ok(!env.errors.length, 'tracker runs without errors ' + env.errors.join(' | '));
}

/* test yourself: answers move mastery, a wrong answer sends a question back */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A,
    S = A.S,
    doc = env.w.document;
  visit(env, '#/learn');
  ok(/Test yourself/.test(doc.body.textContent) && A.quizMastery('sahw') === 0, 'mastery starts at zero');
  A.quizStart('sahw');
  let html = visit(env, '#/learn/quiz/sahw');
  ok(doc.querySelectorAll('.qz-opt').length === 4, 'a question shows four options');
  const right = doc.querySelector('.qz-opt[data-o="0"]');
  A.acts['qz-pick'](right);
  ok(A.quizMastery('sahw') > 0 && !!doc.querySelector('.qz-why.ok'), 'a right answer raises mastery and explains why');
  A.acts['qz-next']();
  const wrong = doc.querySelector('.qz-opt[data-o="1"]');
  A.acts['qz-pick'](wrong);
  ok(!!doc.querySelector('.qz-why.no') && !!doc.querySelector('.qz-opt.right'), 'a wrong answer shows the right one');
  for (let i = 0; i < 10; i++) {
    const o = doc.querySelector('.qz-opt[data-o="0"]');
    if (o && !o.disabled) A.acts['qz-pick'](o);
    const n = doc.querySelector('[data-a="qz-next"]');
    if (n) A.acts['qz-next']();
  }
  ok(!!doc.querySelector('.qz-res'), 'a round ends with its result');
  ok(Object.keys(S.learn.quiz).length >= 8, 'every answered question is remembered');
  const stv = A.quizStats();
  ok(
    stv.seen >= 8 && stv.wrong >= 1 && stv.review >= 1 && stv.acc > 0 && stv.acc < 1,
    'the dashboard counts answers, accuracy and what to review'
  );
  visit(env, '#/learn');
  ok(
    !!doc.querySelector('.qz-dash .qz-kpis') && !!doc.querySelector('[data-t="review"]'),
    'Learn the prayer shows the dashboard and a review round'
  );
  A.quizStart('review');
  visit(env, '#/learn/quiz/review');
  ok(doc.querySelectorAll('.qz-opt').length === 4, 'a review round asks the questions you missed');
  ok(!env.errors.length, 'quiz runs without errors ' + env.errors.join(' | '));
}

/* adhkār in their time; verse numbers in every Qurʾān transliteration */
{
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A,
    D = env.w.DATA;
  const t = A.pday(A.today());
  ok(
    A.timeNote('salah', 'maghrib').indexOf('begins at') > 0 && A.timeNote('salah', 'fajr') === '',
    'a prayer not yet begun is noted; a past one is not'
  );
  ok(
    /open at/.test(A.timeNote('evening', null)) || A.sessionNow() === 'evening',
    'the evening adhkār are noted before ʿAṣr'
  );
  /* the morning and evening adhkār keep their times: open inside, read-only and never reminded outside */
  {
    const H = 3600000,
      gm = (ms) => A.adhkarGate('morning', ms),
      ge = (ms) => A.adhkarGate('evening', ms);
    ok(gm(t.fajr + 60000).open && !gm(t.fajr - 60000).open && !gm(t.dhuhr + 60000).open, 'morning: Fajr until Dhuhr');
    ok(!gm(t.dhuhr + 60000).open && gm(t.dhuhr + 60000).tomorrow, 'morning after Dhuhr opens again tomorrow');
    ok(!gm(t.fajr - H).tomorrow, 'before Fajr the morning opens today, not tomorrow');
    ok(
      ge(t.asr + 60000).open && !ge(t.asr - 60000).open && !ge(t.isha + 2 * H).open,
      'evening: ʿAṣr until after ʿIshāʾ'
    );
    ok(sessionAgrees(), 'the gate and the session of the day agree');
    function sessionAgrees() {
      return ['morning', 'evening'].every((id) => A.adhkarGate(id).open === (A.sessionNow() === id));
    }
    ok(/tomorrow/.test(A.gateText('morning', gm(t.dhuhr + 60000))), 'a closed morning says when it opens again');
  }
  ok(
    ['ikhlas', 'falaq', 'nas', 'z-quls', 'p-fatiha', 'z-baqarah', 'w-imran'].every((k) =>
      /\(1\)|\(285\)|\(190\)/.test(D.items[k].tr)
    ),
    'Qurʾān transliterations are numbered by āyah'
  );
  ok(D.items['w-imran'].tr.split('\n').length === 11, 'Āl ʿImrān 190–200 is transliterated in full');
  ok(
    Object.values(D.items).every((i) => i.lt > 0),
    'every dhikr has its length'
  );
  ok(
    D.items.kursi.rd > 40 &&
      A.pace.rep(Object.assign({ rd: D.items.kursi.rd }, D.items.kursi)) >= D.items.kursi.rd * 1000 * 0.7,
    'a recorded passage is paced against its recording'
  );
  ok(
    ['ar', 'en', 'tr'].every(
      (k) => A.passages(D.items['z-quls'][k]).length === 3 && A.passages(D.items.ikhlas[k]).length === 1
    ) && A.passages(D.items['w-imran'].ar).length === 1,
    'on a picture or a sheet, sūrahs recited together are three passages, each under its own basmalah'
  );
  const tx = A.txSections(D.items['z-quls']);
  ok(
    (tx.match(/class="ln v"/g) || []).length === 30 && (tx.match(/bsm-l/g) || []).length === 6,
    'āyah lines and basmalah dividers render as their own rows'
  );
  ok(
    D.items['z-quls'].en.split(String.fromCharCode(10)).filter((l) => /^In the Name of Allah/.test(l)).length === 3,
    'each of the three Quls opens with its basmalah in the translation'
  );
}

/* Jumuʿah: from Maghrib on Thursday to Maghrib on Friday, with its prayer, its hours and al-Kahf on its pages */
{
  const fri = boot('2026-11-13T10:00:00Z', settled),
    A = fri.w.A,
    f = A.jumuah(),
    root = fri.w.document.documentElement;
  ok(f.on && f.phase === 'day' && f.key === '2026-11-13', 'Friday morning is Jumuʿah, by day');
  const today = visit(fri, '#/');
  ok(root.hasAttribute('data-friday') && /fr-hero/.test(today), 'Friday dresses the app and leads Today with its card');
  ok(!/seek the hour of response before Maghrib/.test(today), 'the Friday occasion line steps aside for the card');
  ok(
    /Jumuʿah/.test(visit(fri, '#/salah')) && !/>Dhuhr</.test(visit(fri, '#/salah')),
    'on Friday the Dhuhr row is Jumuʿah for a brother'
  );
  const jp = visit(fri, '#/jumuah');
  ok(
    /Ṣalāt al-Jumuʿah/.test(jp) && /fr-hr mb/.test(jp) && /fr-hr ls/.test(jp),
    'the Jumuʿah page shows the prayer and the two hours'
  );
  ok(!/If you attend the masjid/.test(jp), 'a brother sees every Sunnah of attending as his');
  visit(fri, '#/kahf');
  ok(/^#\/q\/293/.test(fri.w.location.hash), 'al-Kahf opens in the muṣḥaf at its own page');
  A.S.profile.gender = 'f';
  const sp = visit(fri, '#/jumuah');
  ok(
    /Jumuʿah or Dhuhr/.test(sp) && /If you attend the masjid/.test(sp),
    'a sister sees Jumuʿah or Dhuhr, and the Sunnahs of attending as optional'
  );
  ok(/Jumuʿah or Dhuhr/.test(visit(fri, '#/salah')), 'a sister’s Ṣalāh list names Jumuʿah or Dhuhr');
  A.S.excused.on = true;
  ok(
    /Excused from ṣalāh/.test(visit(fri, '#/jumuah')) && !/data-a="fr-prayed"/.test(visit(fri, '#/jumuah')),
    'on a break, the Friday prayer is not asked of her'
  );
  A.S.excused.on = false;
  A.S.profile.gender = '';
  ok(!fri.errors.length, 'Friday pages open cleanly ' + fri.errors.join(' | '));

  const last = boot('2026-11-13T15:40:00Z', settled);
  ok(last.w.A.jumuah().now === 'last', 'the last hour before Maghrib is lit as the hour of response');
  const thu = boot('2026-11-12T18:00:00Z', settled);
  ok(
    thu.w.A.jumuah().on && thu.w.A.jumuah().phase === 'night' && thu.w.A.jumuah().key === '2026-11-13',
    'Thursday after Maghrib is the night of Jumuʿah'
  );
  const wed = boot('2026-11-11T12:00:00Z', settled);
  visit(wed, '#/');
  ok(
    !wed.w.A.jumuah().on && !wed.w.document.documentElement.hasAttribute('data-friday'),
    'a Wednesday is an ordinary day'
  );
  const after = boot('2026-11-13T17:30:00Z', settled);
  ok(!after.w.A.jumuah().on, 'Jumuʿah ends at Maghrib on Friday');
}

/* fasting looks only backwards: a day that has not come can be planned, never logged */
{
  const env = boot('2026-11-13T10:00:00Z', settled),
    A = env.w.A,
    d = env.w.document;
  visit(env, '#/calendar');
  const btn = d.createElement('button');
  btn.dataset.k = '2026-11-16';
  A.acts['cal-day'](btn);
  const sh = [...d.querySelectorAll('.sheet')].pop();
  ok(
    sh && /Plan a fast/.test(sh.innerHTML) && !sh.querySelector('[data-fast]'),
    'a future day offers a plan, not a log'
  );
  sh.querySelector('[data-plan="sunnah"]').click();
  ok(
    A.S.fastPlan['2026-11-16'] === 'sunnah' && !A.S.fasts['2026-11-16'],
    'planning a fast does not count it as fasted'
  );
  ok(
    /class="[^"]*plan[^"]*"[^>]*data-k|data-k="2026-11-16" class="[^"]*plan/.test(visit(env, '#/calendar')),
    'a planned day is marked on the calendar'
  );
  const eve = boot('2026-11-15T18:00:00Z', JSON.parse(JSON.stringify(A.S)));
  ok(
    eve.w.A.occasion('2026-11-15', true).some((o) => o.t === 'Tomorrow you plan to fast'),
    'the evening before shows the planned fast'
  );
  ok(!env.errors.length, 'fast planning runs cleanly ' + env.errors.join(' | '));
}

/* the morning adhkār end before Dhuhr; the evening ones begin at ʿAṣr */
{
  const am = boot('2026-11-11T09:30:00Z', settled),
    mid = boot('2026-11-11T12:40:00Z', settled),
    pm = boot('2026-11-11T14:30:00Z', settled);
  const t = mid.w.A.pday(mid.w.A.today());
  ok(am.w.A.sessionNow() === 'morning', 'mid-morning is the time of the morning adhkār');
  ok(
    Date.now() &&
      mid.w.A.sessionNow() === null &&
      Date.parse('2026-11-11T12:40:00Z') > t.dhuhr &&
      Date.parse('2026-11-11T12:40:00Z') < t.asr,
    'between Dhuhr and ʿAṣr neither session is due'
  );
  ok(pm.w.A.sessionNow() === 'evening', 'after ʿAṣr is the time of the evening adhkār');
}

/* the basmalah always stands apart from the first āyah: in the Muṣḥaf view, on Today's card and in the translation */
{
  const env = boot('2026-11-13T10:00:00Z', settled),
    A = env.w.A,
    d = env.w.document;
  const all = [];
  A.COLS.forEach((c) =>
    A.items(c.id, c.perPrayer ? 'fajr' : undefined).forEach((it, i) => {
      if (it.qs) all.push({ c, it, i });
    })
  );
  const ikh = all.find((x) => x.it.qs[0].s === 112),
    fat = all.find((x) => x.it.qs[0].s === 1);
  const m1 = d.createElement('div');
  m1.innerHTML = A.mushaf(ikh.it.qs, false);
  ok(
    m1.querySelector('.bsm') && !/بِسْمِ/.test(m1.querySelector('.ayat').textContent),
    'al-Ikhlāṣ: the basmalah is its own line, not part of the first āyah'
  );
  const m2 = d.createElement('div');
  m2.innerHTML = A.mushaf(fat.it.qs, false);
  ok(
    m2.querySelector('.ayat.bsm1') &&
      m2.querySelectorAll('.ayat.bsm1 .am').length === 1 &&
      !/بِسْمِ/.test(m2.querySelectorAll('.ayat')[1].textContent),
    'al-Fātiḥah: its first āyah, the basmalah, has a line of its own'
  );
  const en = d.createElement('div');
  en.innerHTML = A.txLines(ikh.it.en);
  ok(
    en.firstChild.classList.contains('bsm-l') && en.querySelectorAll('.ln.v').length === 4,
    'the translation opens with the basmalah alone, then the numbered āyāt'
  );
  A.dailyDhikr = () => ikh;
  const library = visit(env, '#/adhkar');
  ok(
    /class="card dod[\s\S]*class="bsm"[\s\S]*bsm-l/.test(library),
    'The library’s dhikr of the day keeps the basmalah apart, in the Arabic and the translation'
  );
  ok(!env.errors.length, 'basmalah views run cleanly ' + env.errors.join(' | '));
}

/* Arabic mode reaches the reader, which sits outside the page */
{
  const st = JSON.parse(JSON.stringify(settled));
  st.prefs.lang = 'ar';
  const env = boot('2026-11-02T09:00:00Z', st);
  visit(env, '#/r/hardship/1');
  env.w.__arCheck = () => {
    const h = env.w.document.querySelector('.rd-head h2');
    return h && /[؀-ۿ]/.test(h.textContent);
  };
  global.__arEnv = env;
}

/* audit regression suite: persistence, sanitization, timezone math, prototype safety, and cleanup */
{
  /* 1. S.jumuah survives reload and backup import */
  const jst = JSON.parse(JSON.stringify(settled));
  jst.jumuah = {
    days: { '2026-11-13': { kahf: 1700000000000, ghusl: 1 } },
    khutbah: 15,
    overlay: false,
    kahf: { page: 5, verse: 42 }
  };
  const jenv = boot('2026-11-13T10:00:00Z', jst);
  ok(
    jenv.w.A.S.jumuah &&
      jenv.w.A.S.jumuah.kahf.page === 5 &&
      jenv.w.A.S.jumuah.days['2026-11-13'].kahf === 1700000000000 &&
      jenv.w.A.S.jumuah.khutbah === 15,
    'S.jumuah survives app restart'
  );
  const exported = jenv.w.A.exportJSON();
  jenv.w.A.reset();
  jenv.w.A.importJSON(exported);
  ok(
    jenv.w.A.S.jumuah && jenv.w.A.S.jumuah.kahf.page === 5 && jenv.w.A.S.jumuah.overlay === false,
    'S.jumuah survives backup export and import'
  );

  /* 2. Damaged / crafted backup JSON is sanitized and escaped cleanly */
  const bad = {
    app: 'adhkar',
    state: {
      v: 10,
      loc: { lat: null, lng: null, name: 'Bad' },
      calc: { method: 'bogus', asr: 'bad', highLat: 'bad' },
      prefs: { theme: 'bad', accent: '"><img src=x>', ar: 999, hijriAdj: 99, nudge: { on: true, every: -5 } },
      profile: { name: 'May', since: '"><script>1</script>', onboarded: true },
      notif: { enabled: true, sleep: { on: true, at: '"><svg>' } },
      excused: { on: true, since: '0001-01-01', days: {} },
      counts: { '2026-11-13|morning|a': '999' },
      prayed: { '2026-11-13': null },
      nights: { '2026-11-13': null },
      journal: { items: [{ id: '"><img src=x>', text: 'Dua', since: 'bad' }] },
      learn: { last: { p: '"><img', i: 1, n: 5, at: Date.now() }, qlog: [{ r: '1', n: '2' }] },
      last: { c: 'morning', d: '2026-11-13', p: '"><img' }
    }
  };
  const senv = boot('2026-11-13T10:00:00Z', settled);
  senv.w.A.importJSON(JSON.stringify(bad));
  const BS = senv.w.A.S;
  ok(
    BS.loc === null && BS.calc.method === 'mwl' && BS.prefs.theme === 'auto' && BS.prefs.accent === 'gold',
    'invalid loc and enums fall back safely'
  );
  ok(
    BS.notif.sleep.at === '22:30' && BS.excused.on === false && BS.excused.since === null,
    'invalid sleep time and ancient excused.since are cleared'
  );
  ok(BS.prefs.ar === 54 && BS.prefs.hijriAdj === 2 && BS.prefs.nudge.every === 5, 'numeric prefs are clamped');
  ok(
    BS.learn.last === null && BS.last === null && BS.learn.qlog.length === 0,
    'invalid last/learn pointers and qlog are dropped'
  );
  ok(typeof senv.w.A.totals().dhikr === 'number', 'totals() never throws or concatenates strings on damaged maps');
  const jhtml = visit(senv, '#/journal');
  ok(!jhtml.includes('"><img src=x>'), 'journal id is HTML-escaped');
  const phtml = visit(senv, '#/settings/notifications');
  ok(!phtml.includes('"><svg>') && !senv.errors.length, 'settings and profile render cleanly after damaged import');

  /* 3. A.trkAddPhrase credits daily Sunnah phrase counts (pd) */
  const nenv = boot('2026-11-13T10:00:00Z', settled);
  nenv.w.A.trkAddPhrase('subhanbihamdih', 3);
  ok(
    nenv.w.A.S.tasbih.pd[nenv.w.A.today()] && nenv.w.A.S.tasbih.pd[nenv.w.A.today()].subhanbihamdih === 3,
    'trkAddPhrase updates today per-phrase Sunnah progress'
  );

  /* 4. Timetable print aligns to location timezone, not device midnight */
  const ny = JSON.parse(JSON.stringify(settled));
  ny.loc = { name: 'New York', lat: 40.7128, lng: -74.006, tz: 'America/New_York', cc: 'US' };
  const penv = boot('2026-11-15T12:00:00Z', ny);
  const sheet = penv.w.A.print.sheets('times', 0);
  const nov1Fajr = penv.w.A.fmtTxt(penv.w.A.pday('2026-11-01').fajr);
  ok(
    sheet.includes('<td>' + nov1Fajr + '</td>'),
    'printed timetable uses location civil date (not shifted by device TZ)'
  );

  /* 5. Kahf view exposes unmount; !S.loc provides nightKey; Object.prototype keys safe */
  const kenv = boot('2026-11-13T10:00:00Z', settled);
  ok(typeof kenv.w.A.V.q(['293']).unmount === 'function', 'the muṣḥaf defines unmount to release observers and audio');
  kenv.w.A.S.loc = null;
  ok(kenv.w.A.now().nightKey === kenv.w.A.today(), 'A.now().nightKey falls back to today when location is unset');
  kenv.w.A.S.prefs.lang = 'ar';
  ok(kenv.w.A.T('constructor') === 'constructor', 'i18n lookup ignores Object.prototype keys');
  visit(kenv, '#/toString');
  visit(kenv, '#/c/toString');
  visit(kenv, '#/settings/toString');
  visit(kenv, '#/learn/toString');
  ok(!kenv.errors.length, 'Object.prototype route names never crash router or views');

  /* Being excused from ṣalāh is a sister's alone: nobody else is ever offered it, shown it, or can start it */
  for (const g of ['m', '', 'f']) {
    const st = JSON.parse(JSON.stringify(settled));
    st.profile.gender = g;
    st.excused = { on: true, since: '2026-11-12' };
    if (g !== 'm') st.excused.on = false;
    const e = boot('2026-11-13T07:00:00Z', st),
      seen = ['#/', '#/salah', '#/profile', '#/ramadan', '#/jumuah', '#/learn', '#/tracker']
        .map((h) => visit(e, h))
        .join('');
    ok(!e.w.A.S.excused.on, 'no one is excused by a stray record: ' + g);
    ok(/data-a="break-o/.test(seen) === (g === 'f'), 'offered to sisters alone: "' + g + '"');
    if (g !== 'f') {
      ok(!/Excused/.test(seen), 'and named to no one else: "' + g + '"');
      e.w.A.acts['break-on']();
      visit(e, '#/break');
      ok(
        !e.w.A.S.excused.on && !e.w.document.querySelector('.sheet [data-kind]'),
        'nor can it be started: "' + g + '"'
      );
    }
  }
  /* the sheet asks about the period; a birth is a quiet link, and is not offered again within nine months of the last */
  for (const [last, offered] of [
    ['', true],
    ['2026-06-01', false],
    ['2026-01-10', true],
    ['2026-10-24', true] /* bleeding that comes back within forty days */
  ]) {
    const st = JSON.parse(JSON.stringify(settled));
    st.profile.gender = 'f';
    st.excused = { on: false, since: null, nifas: last ? [{ from: last, to: last }] : [] };
    const e = boot('2026-11-13T07:00:00Z', st);
    visit(e, '#/profile');
    e.w.A.acts['break-on']();
    const sh = e.w.document.querySelector('.sheet'),
      link = sh.querySelector('.brk-birth');
    ok(/Has your period begun/.test(sh.textContent), 'the period is what is asked');
    ok(!!link === offered, 'childbirth after "' + last + '": ' + offered);
    if (link) link.click();
    sh.querySelector('[data-from="t"]').click();
    ok(e.w.A.S.excused.on && e.w.A.S.excused.kind === (offered ? 'nifas' : 'hayd'), 'and is kept as what it was');
    if (last === '2026-10-24') {
      ok(e.w.A.cycle().day === 21, 'the forty days go on from the birth: day ' + e.w.A.cycle().day);
      ok(/After childbirth · day 21/.test(visit(e, '#/')), 'and Today says so');
    }
    if (offered) {
      visit(e, '#/profile');
      e.w.A.acts['brk-birth']();
      ok(e.w.A.S.excused.kind === 'hayd', 'a second tap takes it back');
    }
  }

  /* 6. International Date Line location aligns noon to civil date */
  const idl = JSON.parse(JSON.stringify(settled));
  idl.loc = { name: 'Apia', lat: -13.8333, lng: -171.75, tz: 'Pacific/Apia', cc: 'WS' };
  const idlEnv = boot('2026-11-22T00:00:00Z', idl);
  const apiaDay = idlEnv.w.A.pday('2026-11-22');
  ok(
    idlEnv.w.A.keyAt(apiaDay.dhuhr) === '2026-11-22',
    'IDL location (Pacific/Apia) dhuhr falls on requested civil day'
  );

  /* 7. Logging a prayer on Today refreshes the prayed ring */
  const tenv = boot('2026-11-13T10:00:00Z', settled);
  visit(tenv, '#/');
  const fbtn = tenv.w.document.querySelector('[data-a="dash-pray"][data-p="fajr"]');
  tenv.w.A.acts['dash-pray'](fbtn);
  ok(
    /<b>1<i>\/5<\/i><\/b>/.test(tenv.w.document.getElementById('dash').innerHTML),
    'dash-pray updates the X/5 prayed ring immediately'
  );

  /* 8. History compaction rolls counts older than two months into archivedCounts without changing totals */
  const cenv = boot('2026-11-13T10:00:00Z', settled);
  const oldBk = JSON.parse(cenv.w.A.exportJSON());
  oldBk.state.counts = { '2024-01-10|morning|m1': 33, '2024-01-10|morning|m2': 7, '2026-11-13|morning|m1': 3 };
  cenv.w.A.importJSON(JSON.stringify(oldBk));
  ok(
    !cenv.w.A.S.counts['2024-01-10|morning|m1'] &&
      cenv.w.A.S.archivedCounts['2024-01-10'] === 40 &&
      cenv.w.A.S.counts['2026-11-13|morning|m1'] === 3 &&
      cenv.w.A.totals().dhikr === 43 &&
      cenv.w.A.totals().byDay['2024-01-10'] === 40,
    'counts older than two months compact into archivedCounts with identical totals'
  );
  /* the text written joins the days put away to the rest: it must read back as the whole record */
  {
    const A8 = cenv.w.A,
      kept = () => JSON.parse(cenv.w.localStorage.getItem('adhkar.v10'));
    A8.setCnt('2026-11-13', 'morning', 'm1', 9);
    A8.flushState();
    ok(
      require('node:util').isDeepStrictEqual(kept(), JSON.parse(JSON.stringify(A8.S))),
      'what is saved is the whole record'
    );
    ok(
      kept().archivedItems['2024-01-10']['|morning|m1'] === 33 &&
        A8.S.archivedItems['2024-01-10']['|morning|m1'] === 33,
      'a saved record holds the days put away, and saving leaves them in place'
    );
    ok(A8.totals().byDay['2026-11-13'] === 9, 'totals follow a count made in the same moment');
    const more = JSON.parse(A8.exportJSON());
    more.state.counts = { '2024-02-02|evening|e1': 5 };
    A8.importJSON(JSON.stringify(more), 'merge');
    A8.flushState();
    ok(
      kept().archivedCounts['2024-02-02'] === 5 && !!kept().archivedItems['2024-02-02'],
      'days put away by a merge are saved too'
    );
  }

  /* 9. Backup merge combines two devices without overwriting local settings or higher counts */
  const menv = boot('2026-11-13T10:00:00Z', settled);
  menv.w.A.S.prefs.accent = 'emerald';
  menv.w.A.S.counts['2026-11-13|morning|m1'] = 10;
  menv.w.A.S.prayed['2026-11-13'] = { fajr: 1 };
  menv.w.A.S.journal.items = [{ id: 'j1', text: 'Local dua', since: '2026-11-10' }];
  const other = JSON.parse(menv.w.A.exportJSON());
  other.state.prefs.accent = 'rose';
  other.state.counts = { '2026-11-13|morning|m1': 5, '2026-11-13|evening|e1': 12 };
  other.state.prayed = { '2026-11-13': { dhuhr: 1 } };
  other.state.journal.items = [
    { id: 'j1', text: 'Dup', since: '2026-11-10' },
    { id: 'j2', text: 'Phone dua', since: '2026-11-12' }
  ];
  menv.w.A.importJSON(JSON.stringify(other), 'merge');
  ok(
    menv.w.A.S.prefs.accent === 'emerald' &&
      menv.w.A.S.counts['2026-11-13|morning|m1'] === 10 &&
      menv.w.A.S.counts['2026-11-13|evening|e1'] === 12 &&
      menv.w.A.S.prayed['2026-11-13'].fajr &&
      menv.w.A.S.prayed['2026-11-13'].dhuhr &&
      menv.w.A.S.journal.items.length === 2,
    'backup merge keeps local prefs, takes max counts, and unions prayers and journal'
  );

  /* 10. A.chart.area handles empty data cleanly */
  const box = menv.w.document.createElement('div');
  menv.w.A.chart.area(box, [], {});
  ok(box.innerHTML === '', 'A.chart.area handles empty data without throwing');
}

{
  const { w } = boot('2026-11-24T12:00:00Z', settled);
  const a = w.A;
  const before = JSON.parse(a.exportJSON()).state;
  before.counts = { '2024-01-10|morning|m1': 33 };
  a.importJSON(JSON.stringify(before), 'replace');
  const second = { ...before, counts: { '2024-01-10|evening|e1': 20 } };
  a.importJSON(JSON.stringify(second), 'merge');
  a.importJSON(JSON.stringify(before), 'merge');
  a.importJSON(JSON.stringify(second), 'merge');
  ok(a.totals().byDay['2024-01-10'] === 53, 'raw daily backups restore and archived counts merge idempotently');
  a.S.tasbih.days = { '2026-11-24': 100 };
  a.S.tasbih.pd = { '2026-11-24': { subhanallah: 100 } };
  const next = JSON.parse(a.exportJSON());
  next.state.tasbih.pd['2026-11-24'] = { astaghfirullah: 100 };
  a.importJSON(JSON.stringify(next), 'merge');
  ok(a.S.tasbih.days['2026-11-24'] === 200, 'merged Tracker totals include both distinct phrases');
  w.close();
}
{
  const { w } = boot('2026-11-24T12:00:00Z');
  const a = w.A;
  const incoming = a.exportJSON();
  a.S.saved.push('sample');
  a.S.fasts['2026-11-23'] = 'sunnah';
  w.__native.onImport(incoming);
  const replace = w.document.getElementById('impRep');
  ok(!!replace && a.S.saved.length === 1, 'backup import offers a choice when bookmarks and fasts are present');
  if (replace) replace.click();
  const recovery = w.localStorage.getItem('adhkar.before-import');
  ok(!!recovery && a.readBackup(recovery).fasts['2026-11-23'] === 'sunnah', 'replace saves a restorable copy first');
  a.S.saved.push('keep-me');
  w.__native.onImport(incoming);
  const original = w.Storage.prototype.setItem;
  w.Storage.prototype.setItem = function (key, value) {
    if (key === 'adhkar.v10') throw new w.DOMException('Full', 'QuotaExceededError');
    return original.call(this, key, value);
  };
  w.document.querySelector('.sheet:not(.out) #impRep').click();
  const more = JSON.parse(incoming);
  more.state.quran.days[a.today()] = [9];
  w.__native.onImport(JSON.stringify(more));
  w.document.querySelector('.sheet:not(.out) #impMerge').click();
  ok(!a.quran.on(a.today()) && a.S.saved.includes('keep-me'), 'a full store cannot commit a merge in memory alone');
  w.Storage.prototype.setItem = original;
  ok(a.S.saved.includes('keep-me'), 'a failed replacement write leaves current records in place');
  w.close();
}
{
  const time = '2026-11-24T22:00:00Z';
  const state = { ...settled, loc: { name: 'Makkah', lat: 21.42, lng: 39.82, tz: 'Asia/Riyadh' } };
  const env = boot(time, state);
  env.w.A.setExcused(true);
  const restored = boot(time, JSON.parse(env.w.A.exportJSON()).state);
  ok(
    restored.w.A.S.excused.on && restored.w.A.S.excused.since === '2026-11-25',
    'location date survives a reload during a break'
  );
  env.w.close();
  restored.w.close();
}
{
  let scheduled = [];
  const state = { ...settled, loc: { name: 'Lagos', lat: 6.52, lng: 3.38, tz: 'Africa/Lagos' } };
  const { w } = boot('2026-11-27T00:05:00Z', state, (win) => {
    win.ADHKAR_DESKTOP = true;
    win.DeskBridge = {
      deskSchedule: (json) => {
        scheduled = JSON.parse(json);
      }
    };
  });
  const a = w.A;
  a.S.notif.enabled = true;
  a.S.notif.night.on = true;
  a.S.notif.night.off = 0;
  a.S.notif.friday.on = false;
  a.S.journal.nudge.night = false;
  a.S.journal.nudge.friday = true;
  a.S.journal.items = [{ id: 'sample', text: 'Sample request', since: '2026-11-20' }];
  w.Desk.schedule();
  const tonight = a.pday('2026-11-26').lastThird;
  ok(
    tonight > w.Date.now() &&
      scheduled.some(
        (e) => e.t === tonight && e.route === 'answered/third:' + tonight && e.end === a.pday('2026-11-26').nextFajr
      ),
    'Windows keeps the current night after midnight'
  );
  a.S.notif.night.beforeFajr = 37;
  w.Desk.schedule();
  ok(
    scheduled.some(
      (e) =>
        e.route === 'answered/third:' + tonight &&
        e.t === a.pday('2026-11-26').nextFajr - 37 * 60000 &&
        e.end === a.pday('2026-11-26').nextFajr
    ),
    'Windows follows a custom before-Fajr reminder and keeps the last-third route'
  );
  ok(
    scheduled.some(
      (e) =>
        e.route === 'answered/friday:' + e.t &&
        e.hour &&
        e.end === a.pday('2026-11-27').sunset &&
        !e.body.includes('Sample request')
    ),
    'Windows honors a Friday journal-only reminder'
  );
  a.S.notif.enabled = false;
  a.S.fastPlan['2026-11-28'] = 'sunnah';
  w.Desk.schedule();
  ok(scheduled.length === 0, 'turning reminders off cancels planned-fast notifications too');
  ok(
    a.dayOcc('2026-05-28').some((e) => e.nofast) &&
      !a.dayOcc('2026-05-28').some((e) => /Sunnah fast/.test(e.t)) &&
      !a.occasion('2028-05-07', false).some((e) => e.t === 'Tomorrow is Monday') &&
      /day of ʿĪd/.test(a.occasion('2026-05-27', false)[0].t),
    'fasting recommendations respect Tashrīq and Today prioritizes Eid'
  );
  const sheet = a.sheet('Example', '<button>Example</button>');
  sheet.el.querySelector('button').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok(sheet.closed, 'Escape closes a sheet');
  a.openReader('morning', 0);
  ok(
    w.document.querySelector('.reader').contains(w.document.activeElement),
    'opening the reader moves keyboard focus inside'
  );
  w.close();
}
{
  const { w } = boot('2026-11-24T12:00:00Z', null, (win) => {
    win.AndroidBridge = {};
  });
  const a = w.A;
  for (let i = 0; i < 2; i++) a.obNext();
  const { document } = w;
  ok(!document.querySelector('[data-a="pick-city"][data-ob]'), 'onboarding defers the city list');
  document.querySelector('#obBrowse').click();
  const city = document.querySelector('[data-a="pick-city"][data-ob]');
  if (city) city.click();
  ok(
    !!city && !!document.querySelector('.ob-times') && !document.querySelector('[data-a="coords"]'),
    'choosing a city shows its prayer times and puts the search away'
  );
  document.querySelector('[data-a="ob-find"]').click();
  ok(
    !!document.querySelector('[data-a="coords"]') && !!document.querySelector('#obq'),
    'Change brings the search back'
  );
  a.obNext();
  const sw = document.querySelector('[data-a="ob-prayers"]');
  if (sw) sw.click();
  ok(!!sw && !Object.values(a.S.notif.prayers).some(Boolean), 'onboarding can turn off prayer alerts independently');
  a.S.notif.enabled = true;
  a.N.notifState = () => ({ granted: false, exact: true });
  ok(/Blocked by system/.test(a.V.settings(['notifications']).html), 'reminder settings report OS-level blocking');
  w.close();
}

{
  let download, testReminder;
  const state = { ...settled, loc: { name: 'Lagos', lat: 6.52, lng: 3.38, tz: 'Africa/Lagos' } };
  const { w } = boot('2026-11-24T13:00:00Z', state, (win) => {
    win.AndroidBridge = {
      audioPlay() {},
      audioHave() {
        return '[]';
      },
      audioDownload(list, tag) {
        download = { list: JSON.parse(list), tag };
      },
      testReminder(title) {
        testReminder = title;
        return true;
      }
    };
  });
  const a = w.A;
  a.S.prayed[a.today()] = {};
  a.acts['dash-pray']({ dataset: { p: 'dhuhr' } });
  ok(
    !!w.document.querySelector('#dash a[href^="#/r/salah/"][href$="/dhuhr"]'),
    'logging a prayer offers its after-prayer reader directly'
  );
  const div = w.document.createElement('div');
  div.innerHTML = a.audio.collectionButton('morning');
  const button = div.firstElementChild;
  if (button) {
    a.acts['au-get-collection'](button);
    w.document.querySelector('.sheet:not(.out) [data-ok]').click();
  }
  ok(
    !!download &&
      download.tag === 'collection-morning' &&
      download.list.length === a.audio.collection('morning').length &&
      download.list.length < a.audio.all().length,
    'collection download sends only its missing files to the native bridge'
  );
  a.acts['test-reminder']();
  ok(testReminder === 'Test reminder', 'test reminder uses the native notification bridge');
  w.close();
}

{
  /* the floating island's counts come over in batches; each is counted once, also after a backup merge, and the
     native mirror wins at start when the WebView lost its last write */
  let held = '{}';
  const day = '2026-11-24';
  const { w } = boot('2026-11-24T13:00:00Z', settled, (win) => {
    win.AndroidBridge = {
      takeNudgeTally() {
        return held;
      }
    };
  });
  const a = w.A,
    id = a.nudgePhrases()[0].id,
    total = () => a.S.tasbih.days[day] || 0,
    before = total();
  held = JSON.stringify({ ['@batch']: 'b1', [id + '|' + Date.parse('2026-11-24T12:00:00Z') + '|' + day]: 7 });
  a.takeNudges();
  ok(total() === before + 7, 'a batch from the island is counted');
  a.takeNudges();
  ok(total() === before + 7, 'the same batch offered again is not counted twice');
  const copy = JSON.stringify({ app: 'adhkar', state: JSON.parse(JSON.stringify(a.S)) });
  a.S.tasbih.nudgeSeen = [];
  a.mergeSync(copy);
  a.takeNudges();
  ok(total() === before + 7 && a.S.tasbih.nudgeSeen.indexOf('b1') >= 0, 'a merged backup brings its batch receipts');
  w.close();
  const saved = JSON.parse(JSON.stringify(a.S));
  const newer = Object.assign({}, saved, { savedAt: saved.savedAt + 5000, fasts: { [day]: 'sunnah' } });
  const env = boot('2026-11-24T13:00:00Z', saved, (win) => {
    win.AndroidBridge = {
      loadState() {
        return JSON.stringify(newer);
      }
    };
  });
  ok(env.w.A.S.fasts[day] === 'sunnah', 'a newer native mirror is preferred over an older WebView copy');
  env.w.close();
}

{
  /* iOS shim & UI: boots the app with ios/shim.js under adhkar-app://app and verifies bridge calls and iOS-specific settings */
  const iosShimSrc = fs.readFileSync(path.join(ROOT, 'ios/shim.js'), 'utf8');
  const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>\n/g, '');
  const posted = [],
    prompted = [];
  const dom = new JSDOM(html, {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    url: 'adhkar-app://app/index.html#/'
  });
  const w = dom.window;
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  w.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.scrollTo = () => {};
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.webkit = {
    messageHandlers: {
      adhkar: {
        postMessage(msg) {
          posted.push(msg);
        }
      }
    }
  };
  const curVer = fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim().split(/\r?\n/)[0];
  w.prompt = (key, def) => {
    prompted.push([key, def]);
    if (key === '__adhkar__:version') return JSON.stringify({ r: curVer });
    if (key === '__adhkar__:updateCan') return JSON.stringify({ r: '' });
    if (key === '__adhkar__:notificationState')
      return JSON.stringify({ r: '{"granted":true,"exact":true,"nextAt":0}' });
    if (key === '__adhkar__:audioHave') return JSON.stringify({ r: '[]' });
    if (key === '__adhkar__:audioUsage') return JSON.stringify({ r: 0 });
    if (key === '__adhkar__:overlayOk' || key === '__adhkar__:dndOk' || key === '__adhkar__:batteryOk')
      return JSON.stringify({ r: true });
    return JSON.stringify({ r: null });
  };
  const mem = {};
  Object.defineProperty(w, 'localStorage', {
    value: {
      getItem: (k) => (k in mem ? mem[k] : null),
      setItem: (k, v) => {
        mem[k] = String(v);
      },
      removeItem: (k) => {
        delete mem[k];
      }
    }
  });
  w.localStorage.setItem('adhkar.v10', JSON.stringify(settled));
  w.eval(iosShimSrc);
  const order = [
    ...fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)
  ].map((m) => m[1]);
  for (const src of order) w.eval(fs.readFileSync(path.join(WEB, src), 'utf8'));
  w.A.S.notif.enabled = true;
  w.A.S.prefs.nudge.on = true;
  const reading = w.A.V.settings(['reading']).html;
  const notifs = w.A.V.settings(['notifications']).html;
  const device = w.A.V.settings(['device']).html;
  const fri = w.A.V.jumuah().html;
  ok(
    w.ADHKAR_IOS === true && w.document.documentElement.classList.contains('is-ios'),
    'iOS shim marks the page as iOS'
  );
  ok(w.A.N.version() === curVer, 'iOS shim resolves synchronous version via prompt bridge');
  ok(!/Volume keys count/.test(reading), 'iOS hides Android volume-key counting option');
  ok(
    !/Also over other apps/.test(notifs) && !/Silence my phone/.test(notifs),
    'iOS hides Android overlay and DND controls'
  );
  ok(
    /Test haptics/.test(device) && !/Quick settings tile/.test(device),
    'iOS device settings show haptics without Android tiles'
  );
  ok(!/The hour, over other apps/.test(fri), 'iOS Jumuʿah screen hides Android overlay toggle');
  w.A.N.haptic('tick');
  ok(
    posted.some((m) => m.fn === 'haptic'),
    'iOS async bridge calls go through WKScriptMessageHandler'
  );
  w.close();
}

/* Ramaḍān: missed days and break days are both made up; the page shows the month, the make-up fasts and tonight */
{
  const st = JSON.parse(JSON.stringify(settled));
  st.excused = { on: false, since: null, days: { '2027-02-14': 1, '2027-02-15': 1 }, cycles: [], habit: {} };
  st.ramadan = { skip: { '2027-02-24': 1 }, taraweeh: { '2027-03-03': 11 }, khatm: { juz: { 1: 1, 2: 1 }, done: 0 } };
  st.fasts = { '2026-12-01': 'qada' };
  const env = boot('2027-03-05T14:20:00Z', st),
    A = env.w.A,
    doc = env.w.document;
  const q = A.qadaOwed();
  ok(
    q.brk === 2 && q.skipped === 1 && q.missed === 3 && q.owed === 3 && q.made === 0,
    'a missed Ramaḍān day is made up like a break day, and a make-up kept before any miss answers none ' +
      JSON.stringify(q)
  );
  const beforeFasts = JSON.stringify(A.S.fasts);
  visit(env, '#/ramadan');
  ok(JSON.stringify(A.S.fasts) === beforeFasts, 'opening Ramadan writes no fasting record');
  ok(doc.querySelectorAll('.rmd.unlogged').length > 0, 'unlogged days are distinct from missed days');
  A.S.ramadan.khatm.juz = {};
  for (let j = 1; j <= 30; j++) A.acts['rm-juz']({ dataset: { v: String(j) } });
  ok(
    A.S.ramadan.khatm.done === 0 && Object.keys(A.S.ramadan.khatm.juz).length === 30,
    'the last juz stays editable before saving'
  );
  A.acts['rm-juz']({ dataset: { v: '30' } });
  ok(!A.S.ramadan.khatm.juz[30] && A.S.ramadan.khatm.done === 0, 'an accidental last juz can be corrected');
  A.acts['rm-juz']({ dataset: { v: '30' } });
  A.acts['rm-khatm-save']();
  doc.querySelector('.sheet [data-ok]').click();
  ok(A.S.ramadan.khatm.done === 1 && !Object.keys(A.S.ramadan.khatm.juz).length, 'confirmation saves one khatm');
  ok(
    !!doc.querySelector('.rm-qada') && doc.querySelector('.rm-qada .ring [data-n]').dataset.n === '3',
    'the make-up fasts card counts what is owed'
  );
  ok(
    doc.querySelector('.rmd.today').getAttribute('aria-current') === 'date' &&
      doc.querySelector('.rm-tw [data-v="8"]').getAttribute('aria-label') === 'Log 8 rakʿahs',
    'today and the rakʿah choices say what they are'
  );
  /* after Ramaḍān: make-ups count in order, never a future one; the button never replaces another fast or logs ʿĪd */
  {
    const st2 = JSON.parse(JSON.stringify(st));
    st2.fasts = { '2026-12-01': 'qada', '2027-03-15': 'qada', '2027-04-30': 'qada', '2027-03-19': 'mon' };
    const e2 = boot('2027-03-19T09:00:00Z', st2),
      A2 = e2.w.A,
      q2 = A2.qadaOwed();
    ok(
      q2.made === 1 && q2.owed === 2,
      'only make-ups kept after a miss, and not in the future, count ' + JSON.stringify(q2)
    );
    visit(e2, '#/ramadan');
    A2.acts['rm-qada']();
    ok(A2.S.fasts['2027-03-19'] === 'mon', 'logging a make-up never replaces a fast already logged today');
    const e3 = boot('2027-03-09T09:00:00Z', st);
    e3.w.A.acts['rm-qada']();
    ok(!e3.w.A.S.fasts['2027-03-09'], 'no make-up fast is logged on ʿĪd');
  }
  ok(
    doc.querySelectorAll('.rmgrid .rmd.off').length === 1 && doc.querySelectorAll('.rmd.ex').length === 2,
    'the month shows a missed day and the break days'
  );
  ok(
    !!doc.querySelector('.rm-arc [data-rm-orb]') && !!doc.querySelector('[data-rm-cd]'),
    'the Ramaḍān card has its live countdown and the arc of the fast'
  );
  ok(doc.querySelectorAll('.rm-ten .rn.now').length === 1, 'tonight is marked among the last ten nights');
  ok(
    doc.querySelector('.rm-dua .ar').textContent === env.w.DATA.items['r-qadr'].ar,
    'the duʿāʾ of Laylat al-Qadr is shown from the verified data'
  );
  ok(
    !!doc.querySelector('.rm-tw') && !!doc.querySelector('.rm-kh .rm-pace'),
    'tarāwīḥ and the khatm pace are shown in Ramaḍān'
  );
  visit(env, '#/answered');
  ok(
    doc.querySelectorAll('.ans-dial .dl-w').length > 0 && !!doc.querySelector('[data-dl-hand]'),
    'the times of duʿāʾ are drawn on a dial of the day'
  );
  const pre = boot('2026-11-28T10:00:00Z', settled);
  visit(pre, '#/ramadan');
  ok(!pre.w.document.querySelector('.rm-tw'), 'tarāwīḥ waits for Ramaḍān');
  ok(
    !!pre.w.document.querySelector('.rm-daily-cta [data-a="rm-share"]'),
    'pre-Ramaḍān page offers browsing the Day 1 to ʿĪd cards'
  );
}

/* Ramaḍān: one tap for the day's three, the month as it is sighted, fasts owed from before, zakāt al-fiṭr, Shawwāl */
{
  const st = JSON.parse(JSON.stringify(settled));
  const env = boot('2027-02-18T14:00:00Z', st),
    A = env.w.A,
    doc = env.w.document,
    set = (by, w) => {
      const b = w === 'eid' ? A.shift(A.ramadanInfo().start, A.ramadanInfo().len) : A.ramadanInfo().start,
        m = A.monthMove(b, by, w !== 'eid');
      if (m) Object.assign(A.S.prefs, { hijriAdj: m.adj, hijriFrom: m.from, hijriPrev: m.prev });
      return !!m;
    },
    month = () => {
      const i = A.ramadanInfo();
      return i.start + '/' + i.len;
    };
  visit(env, '#/');
  ok(doc.querySelectorAll('.rm-now .rm-do').length === 3, 'Today offers the fast, tarāwīḥ and the juzʾ in one row');
  ['rm-fast', 'rm-tw-now', 'rm-juz-now'].forEach((a) => A.acts[a]());
  ok(
    A.S.fasts['2027-02-18'] === 'ramadan' && A.S.ramadan.taraweeh['2027-02-17'] === 1 && !!A.S.ramadan.khatm.juz[1],
    'one tap logs today’s fast, last night’s tarāwīḥ and the next juzʾ'
  );
  ['rm-fast', 'rm-tw-now', 'rm-juz-now'].forEach((a) => A.acts[a]());
  ok(
    !A.S.fasts['2027-02-18'] && !A.S.ramadan.taraweeh['2027-02-17'] && !A.S.ramadan.khatm.juz[1],
    'a second tap takes each back'
  );
  /* 1448 here: 8 February to 8 March, 29 days, after a Shaʿbān that ends on 7 February */
  const was = month(),
    sha = A.hijri('2027-02-07').d;
  ok(was === '2027-02-08/29', 'Ramaḍān 1448 by Umm al-Qurā ' + was);
  ok(set(1, 'eid') && month() === '2027-02-08/30', 'a thirtieth day is added and the first day stays ' + month());
  ok(
    A.hijri('2027-03-09').d === 30 && A.hijri('2027-03-09').m === 9 && A.hijri('2027-03-10').d === 1,
    'the added day is the 30th and ʿĪd follows it'
  );
  ok(!A.monthMove('2027-03-10', 1), 'no month of 31 days');
  ok(set(-1, 'eid') && month() === was && !A.S.prefs.hijriFrom && !A.S.prefs.hijriAdj, 'and it can be taken back');
  ok(!A.monthMove('2027-03-09', -1), 'no month of 28 days');
  ok(
    set(1) && A.ramadanInfo().start === '2027-02-09' && A.hijri('2027-02-08').m === 8,
    'Ramaḍān can begin a day later (Shaʿbān had ' + sha + ') ' + month()
  );
  ok(set(-1) && month() === was, 'and back ' + month());
  env.w.close();

  const owe = boot('2026-12-20T10:00:00Z', st),
    O = owe.w.A;
  O.S.fasts['2026-12-10'] = 'qada';
  for (let i = 0; i < 3; i++) O.acts['rm-owed']({ dataset: { d: '1' } });
  ok(O.qadaOwed().owed === 3, 'fasts owed from earlier years are counted from the day they are entered');
  O.acts['rm-qada']();
  ok(O.qadaOwed().owed === 2 && O.qadaOwed().made === 1, 'and a make-up fast answers one');
  owe.w.close();

  const last = boot('2027-03-07T15:00:00Z', st),
    L = last.w.A;
  visit(last, '#/');
  ok(/Zakāt al-fiṭr/.test(last.w.document.getElementById('app').innerHTML), 'Today recalls zakāt al-fiṭr on the 28th');
  L.acts['rm-fitr']();
  visit(last, '#/ramadan');
  visit(last, '#/');
  ok(!L.fitrRow() && L.S.ramadan.fitr[1448] === 1, 'until it is given');
  last.w.close();

  /* days never logged are asked about after the month, and become make-up fasts only when you say so */
  const gapFasts = {};
  for (let i = 1; i <= 29; i++)
    if (![4, 9].includes(i)) gapFasts[new Date(Date.UTC(2027, 1, 7 + i)).toISOString().slice(0, 10)] = 'ramadan';
  const gap = boot('2027-03-10T10:00:00Z', { ...st, fasts: gapFasts }),
    G = gap.w.A;
  ok(G.lastRamadan().gaps.join() === '2027-02-11,2027-02-16' && G.qadaOwed().owed === 0, 'two days were never logged');
  visit(gap, '#/');
  ok(!!gap.w.document.querySelector('[data-a="rm-gaps"]'), 'Today asks about them in Shawwāl');
  G.acts['rm-gaps']();
  const tapGap = (d, v) => gap.w.document.querySelector('[data-gap="' + d + '"][data-v="' + v + '"]').click();
  tapGap('2027-02-11', 'missed');
  tapGap('2027-02-16', 'fasted');
  ok(
    G.qadaOwed().owed === 1 && G.S.fasts['2027-02-16'] === 'ramadan' && !G.lastRamadan().gaps.length && !G.gapsRow(),
    'each is answered, and the one not fasted is owed'
  );
  visit(gap, '#/ramadan');
  ok(gap.w.document.querySelectorAll('.rmgrid [data-a="rm-day"]').length === 29, 'the month can still be corrected');
  gap.w.close();

  const eid = boot('2027-03-09T07:00:00Z', st);
  visit(eid, '#/ramadan');
  ok(
    /Mubārak/.test(eid.w.document.querySelector('h1').textContent) &&
      eid.w.document.querySelector('[data-a="rm-six"]').getAttribute('aria-disabled') === 'true',
    'ʿĪd has its own page and no fast is offered on it'
  );
  eid.w.close();

  const sh = boot('2027-03-15T10:00:00Z', { ...st, fasts: { '2027-03-11': 'sunnah', '2027-03-12': 'qada' } }),
    Q = sh.w.A;
  visit(sh, '#/ramadan');
  ok(sh.w.document.querySelectorAll('.rm-six .rm-stars .on').length === 1, 'a make-up fast is not one of the six');
  Q.acts['rm-six']();
  ok(sh.w.document.querySelectorAll('.rm-six .rm-stars .on').length === 2, 'today is logged as one of the six');
  ok(![eid, sh, last, owe, env].some((e) => e.errors.length), 'the season’s pages run cleanly');
  sh.w.close();
}

/* Duʿāʾ intervals link the live chip and reminders to the same actual window. */
{
  const state = { ...settled, iqama: { ...settled.iqama, on: false } };
  let scheduled = [];
  const env = boot('2026-12-09T11:00:00Z', state, (win) => {
    win.ADHKAR_DESKTOP = true;
    win.DeskBridge = {
      deskSchedule: (json) => {
        scheduled = JSON.parse(json);
      }
    };
  });
  const { w } = env,
    a = w.A,
    key = '2026-12-09',
    t = a.pday(key);
  const day = () => a.answerWindows(key);
  ok(!day().some((v) => v.id === 'after' || v.id === 'iqamah'), 'no synthetic after-prayer or iqāmah window');
  const midAns = a.answered(t.fajr + 3600000);
  ok(
    midAns.next && midAns.next.id === 'iqamah' && midAns.next.p === 'dhuhr' && midAns.next.from === t.dhuhr,
    'without masjid iqāmah enabled, next duʿāʾ time still surfaces the upcoming prayer adhān rather than skipping to the last third of the night'
  );
  a.S.iqama.on = true;
  a.S.iqama.dhuhr = 1;
  a.S.notif.enabled = true;
  a.S.journal.nudge.adhan = 'dhuhr';
  a.S.journal.items = [{ id: 'sample', text: 'Private text', since: key }];
  w.Desk.schedule();
  ok(
    scheduled.some(
      (e) =>
        e.t === t.dhuhr &&
        e.end === t.dhuhr + 60000 &&
        e.route === 'answered/iqamah:' + t.dhuhr &&
        !e.body.includes('Private text')
    ),
    'short iqāmah reminder fires at adhān and expires before iqāmah passes'
  );
  const friday = a.pday('2026-12-11');
  const shifted = w.Prayer.day('2026-12-11', { lat: 51.5074, lng: -0.1278, adj: { maghrib: 15 } });
  ok(
    friday.sunset === shifted.sunset &&
      friday.lastThird === shifted.lastThird &&
      shifted.maghrib - friday.maghrib === 15 * 60000,
    'Maghrib timetable adjustments leave actual sunset and last-third start alone'
  );
  const selected = day().find((v) => v.id === 'iqamah' && v.p === 'dhuhr');
  w.Date.now = () => selected.from + 1000;
  a.setExcused(true, key);
  visit(env, '#/');
  const chip = w.document.querySelector('[data-ans-float]');
  const link = chip.querySelector('[data-ans-link]');
  ok(
    !chip.hidden && link.getAttribute('href') === '#/' + a.answerRoute(selected),
    'active chip targets the exact scheduled window during a ṣalāh break'
  );
  w.Date.now = () => selected.to;
  a.answerCountdownTick(w.document.getElementById('app'));
  ok(chip.hidden, 'live chip retires at the exact end');
  visit(env, link.getAttribute('href'));
  ok(
    w.document.querySelector('[data-dl-c]').textContent.includes('Window ended') &&
      !!w.document.querySelector('.dl-win[aria-pressed="true"]'),
    'late link preserves the selected window and shows it ended'
  );
  w.close();
}

/* Keep the permission and Live Activity flows on the same dial. */
{
  let granted = false,
    requests = 0;
  const env = boot('2026-12-09T03:00:00Z', settled, (w) => {
    w.AndroidBridge = { overlayOk: () => granted, openOverlay: () => requests++ };
  });
  visit(env, '#/answered');
  const grant = () => env.w.document.querySelector('[data-a="fr-ov-grant"]');
  grant()?.click();
  ok(requests === 1, 'Android dial requests the system overlay permission');
  granted = true;
  env.w.__native.onResume();
  ok(!grant(), 'dial refreshes the permission state on return');
  env.w.close();

  const activities = [];
  const ios = boot('2026-12-09T03:00:00Z', settled, (w) => {
    w.ADHKAR_IOS = true;
    w.AndroidBridge = { liveActivity: (json) => activities.push(JSON.parse(json)) };
  });
  const a = ios.w.A,
    selected = a.answerCountdown(ios.w.Date.now())[0];
  a.S.prefs.duaLive = true;
  a.answerActivitySync(true);
  const activity = activities.at(-1);
  ok(
    activity?.action === 'start' && activity.route === a.answerRoute(selected) && activity.endAt === selected.to,
    'iOS starts an opted-in Live Activity with the same route and deadline'
  );
  a.S.prefs.duaLive = false;
  a.answerActivitySync(true);
  ok(activities.at(-1)?.action === 'end', 'iOS ends the Live Activity when the user turns it off');
  ios.w.close();
}

/* v13.10 release-gate checks: web remindersOn, Arabic Qibla, qaḍāʾ filter, break bead cap, Ramaḍān/ʿĪd dual share cards */
{
  /* 1. Web without native bridge reports reminders Off even though defaults() has notif.enabled = true */
  const webEnv = boot('2026-11-28T10:00:00Z', settled);
  const wA = webEnv.w.A;
  ok(
    wA.S.notif.enabled === true && wA.remindersOn() === false,
    'web reports A.remindersOn() false without a native bridge'
  );
  visit(webEnv, '#/profile');
  ok(
    !/Reminders<\/span><b>On<\/b>/.test(webEnv.w.document.body.innerHTML),
    'web profile does not claim reminders are On'
  );
  visit(webEnv, '#/salah');
  ok(
    !webEnv.w.document.querySelector('[data-a="bell"][aria-pressed="true"]'),
    'web prayer bells do not appear active when notifications cannot fire'
  );
  visit(webEnv, '#/journal');
  ok(
    !webEnv.w.document.querySelector('[data-a="dua-nudge"][aria-checked="true"]'),
    'web journal reminder switches stay Off without a native bridge'
  );
  visit(webEnv, '#/purity/wudu/1');
  webEnv.w.A.rerender();
  ok(
    !!webEnv.w.document.querySelector('.pu.no-anim'),
    'same-step purity rerender suppresses entrance animation to avoid flashes'
  );
  webEnv.w.close();

  /* 2. Arabic Qibla uses full Arabic cardinal words and localized digits */
  const arQ = boot('2026-11-28T10:00:00Z', { ...settled, prefs: { ...settled.prefs, lang: 'ar' } });
  visit(arQ, '#/qibla');
  const qTxt = arQ.w.document.body.textContent;
  ok(
    /جنوب شرق|شمال شرق|جنوب غرب|شمال غرب|شمال|جنوب|شرق|غرب/.test(qTxt) && /[٠-٩]+°/.test(qTxt),
    'Arabic Qibla shows full Arabic compass words and Arabic digits'
  );

  /* 3. Break-day beads are capped with an overflow chip when a long recorded habit would overflow the row */
  const brkEnv = boot('2026-11-28T10:00:00Z', {
    ...settled,
    profile: { ...settled.profile, gender: 'f' },
    excused: {
      on: true,
      since: '2026-11-26',
      cycles: [{ from: '2026-09-01', to: '2026-09-25' }]
    }
  });
  visit(brkEnv, '#/');
  const beads = brkEnv.w.document.querySelectorAll('.brk-beads i').length;
  ok(
    beads === 14 && /\+11/.test((brkEnv.w.document.querySelector('.brk-beads') || {}).textContent || ''),
    'break beads cap overflow with a +N chip'
  );
  brkEnv.w.close();

  /* 4. Ramaḍān Day 1–30, Odd Nights, ʿĪd al-Fiṭr & Shawwāl shareable cards */
  const rmEnv = boot('2027-03-04T14:00:00Z', settled); /* Ramaḍān 25, odd night */
  const rA = rmEnv.w.A;
  const totalCards = rA.ramadanCardCount();
  let allVerified = totalCards === 32;
  for (let i = 0; i < totalCards; i++) {
    const e = rA.ramadanDayEntry(i);
    if (!e || !e.ar || !e.en || !e.ref) allVerified = false;
  }
  ok(allVerified, 'all 32 Ramaḍān Day 1–30, ʿĪd and Shawwāl cards resolve to verified verbatim Arabic and English');
  ok(
    rA.ramadanDayEntry(1).entry.k === 'muslim:1080' &&
      rA.ramadanDayEntry(4).g === 'Ḥasan (al-Albānī)' &&
      rA.ramadanDayEntry(28).entry.k === 'muslim:1170',
    'Day 2 (Muslim 1080), Day 5 (Ḥasan al-Albānī), and Night 29 (Muslim 1170) carry exact verified sources and grades'
  );
  visit(rmEnv, '#/');
  ok(
    !!rmEnv.w.document.querySelector('.rm-daily.is-odd [data-a="rm-share"]'),
    'Today shows the odd-night shareable card during the last ten'
  );
  rA.openRamadanShare(26);
  const sh = rmEnv.w.document.querySelector('.sheet:not(.out)');
  ok(
    !!sh &&
      !!sh.querySelector('[data-fmt="status"]') &&
      !!sh.querySelector('[data-fmt="post"]') &&
      !!sh.querySelector('[data-rm-step="1"]') &&
      sh.querySelectorAll('[data-rm-jump]').length === 4,
    'Ramaḍān share sheet exposes dual Status/Post formats and Day 1 to ʿĪd navigation'
  );
  /* Verify qadaOwed ignores any qada entry mistakenly recorded inside Ramaḍān */
  rA.S.fasts['2027-02-20'] = 'qada';
  ok(rA.qadaOwed().made === 0, 'qadaOwed ignores qada entries inside Ramaḍān');
  rmEnv.w.close();

  /* 5. ʿĪd al-Fiṭr (1 Shawwāl = 2027-03-09) shows the ʿĪd shareable card on Today, including in Arabic mode */
  const eidEnv = boot('2027-03-09T09:00:00Z', settled);
  visit(eidEnv, '#/');
  ok(
    !!eidEnv.w.document.querySelector('.rm-daily.is-eid') && /ʿĪd Mubārak/.test(eidEnv.w.document.body.textContent),
    'Today shows the ʿĪd al-Fiṭr shareable card on 1 Shawwāl'
  );
  eidEnv.w.close();

  const eidAr = boot('2027-03-09T09:00:00Z', { ...settled, prefs: { ...settled.prefs, lang: 'ar' } });
  visit(eidAr, '#/');
  ok(
    !!eidAr.w.document.querySelector('.rm-daily.is-eid') &&
      !eidAr.w.document.querySelector('.rm-daily .rm-daily-en') &&
      /عيد الفطر/.test(eidAr.w.document.querySelector('.rm-daily').textContent),
    'Arabic mode renders the ʿĪd shareable card purely in Arabic'
  );

  /* 6. Sol 6.2 regressions: per-prayer break eligibility, multi-break ended map, OS-blocked reminders, Jumuʿah guard, Qibla static fallback */
  {
    const lagos = {
      ...settled,
      profile: { ...settled.profile, gender: 'f' },
      loc: { name: 'Lagos', lat: 6.52, lng: 3.38, tz: 'Africa/Lagos' }
    };
    const b1 = boot('2026-02-19T12:20:00Z', {
      ...lagos,
      excused: {
        on: true,
        since: '2026-02-15',
        days: { '2026-02-15': 1, '2026-02-16': 1, '2026-02-17': 1, '2026-02-18': 1 }
      }
    });
    const A1 = b1.w.A;
    A1.setExcused(false); /* ends at 13:20 Lagos (after Fajr/sunrise, during Dhuhr) */
    ok(
      A1.prayerExcused('2026-02-19', 'fajr') && !A1.prayerExcused('2026-02-19', 'dhuhr'),
      'ending a break at Dhuhr excuses Fajr and enables Dhuhr'
    );
    visit(b1, '#/');
    const dots = Array.from(b1.w.document.querySelectorAll('#dash [data-a="dash-pray"]')).map((x) => x.dataset.p);
    ok(
      !dots.includes('fajr') && dots.includes('dhuhr') && dots.length === 4,
      'Today dash hides excused Fajr and shows 4 remaining prayers'
    );
    A1.acts['dash-pray']({ dataset: { p: 'fajr' } });
    ok(!(A1.S.prayed['2026-02-19'] || {}).fajr, 'dash-pray rejects excused Fajr');
    /* Starting a second break later preserves the prior break day end timestamp */
    const snap = JSON.parse(A1.exportJSON());
    b1.w.close();

    const b2 = boot('2026-03-19T10:00:00Z', snap.state);
    const A2 = b2.w.A;
    A2.setExcused(true);
    ok(
      A2.breakEndedOn('2026-02-19') && !A2.prayerExcused('2026-02-19', 'dhuhr'),
      'a second break does not revoke the earlier break day prayer eligibility'
    );
    b2.w.close();
  }

  /* 7. OS-blocked notifications reflect Off across Friday, Ramaḍān, Night, and Ḍuḥā while preserving saved prefs */
  {
    let permissionRequests = 0;
    const osEnv = boot('2026-11-27T12:00:00Z', settled, (win) => {
      win.AndroidBridge = {
        notificationState() {
          return JSON.stringify({ granted: false, exact: true });
        },
        requestNotifications() {
          permissionRequests++;
        }
      };
    });
    const oA = osEnv.w.A;
    oA.S.notif.enabled = true;
    oA.S.notif.friday.on = true;
    oA.S.notif.ramadan.suhoor = true;
    oA.S.notif.ramadan.iftar = true;
    ok(oA.remindersOn() === false, 'A.remindersOn() is false when OS denies notification permission');
    visit(osEnv, '#/jumuah');
    ok(
      !osEnv.w.document.querySelector('[data-a="fr-notif"][aria-checked="true"]'),
      'Friday switch shows Off when OS blocks notifications'
    );
    visit(osEnv, '#/ramadan');
    ok(
      !osEnv.w.document.querySelector('[data-a="rm-n"][aria-checked="true"]'),
      'Suḥūr and Ifṭār switches show Off when OS blocks notifications'
    );
    ok(
      oA.S.notif.friday.on === true && oA.S.notif.ramadan.suhoor === true,
      'saved preferences stay intact while OS blocks delivery'
    );
    const salahHtml = visit(osEnv, '#/salah');
    ok(
      /System notifications are blocked\./.test(salahHtml) && /data-a="os-settings"/.test(salahHtml),
      'Ṣalāh shows OS-blocked banner and Settings shortcut when OS denies permission'
    );
    oA.acts.bell({ dataset: { k: 'fajr' } });
    ok(permissionRequests === 0, 'an OS-blocked Ṣalāh bell leaves recovery to system Settings');
    osEnv.w.close();
  }

  /* 8. Jumuʿah fr-prayed works on Friday after Dhuhr, ticks cleanly, and refuses stale clicks after Friday Maghrib */
  {
    const friOk = boot('2026-11-27T14:00:00Z', settled);
    const fA = friOk.w.A;
    visit(friOk, '#/jumuah');
    const v = fA.V.jumuah();
    v.tick(friOk.w.document.getElementById('app'));
    fA.acts['fr-prayed']({ dataset: { d: '2026-11-27' } });
    ok(!!(fA.S.prayed['2026-11-27'] || {}).dhuhr, 'fr-prayed marks Jumuʿah prayed during Friday afternoon');
    ok(!friOk.errors.length, 'Jumuʿah tick runs cleanly on Friday');
    friOk.w.close();

    const satEnv = boot('2026-11-28T10:00:00Z', settled);
    const sA = satEnv.w.A;
    sA.acts['fr-prayed']({ dataset: { d: '2026-11-27' } });
    ok(!(sA.S.prayed['2026-11-27'] || {}).dhuhr, 'fr-prayed ignores stale checkbox taps after Friday Maghrib');
    satEnv.w.close();
  }

  /* 9. Qibla static fallback before sensor sample & after sunset */
  {
    const qEnv = boot('2026-11-28T22:00:00Z', settled); /* night in London */
    visit(qEnv, '#/qibla');
    ok(
      /Face \d+° from true north/.test((qEnv.w.document.getElementById('qmsg') || {}).textContent || ''),
      'Qibla shows static bearing guidance until a real sensor sample arrives'
    );
    qEnv.w.A.acts['q-mode']({ dataset: { v: 'sun' } });
    ok(
      (qEnv.w.document.getElementById('qlbl') || {}).textContent === 'from north',
      'Qibla sun mode shows from north instead of sun at top after sunset'
    );
    qEnv.w.close();
  }

  /* 9a. everything in the app is on one page, and each entry opens something */
  {
    const xEnv = boot('2026-11-28T09:00:00Z', settled);
    visit(xEnv, '#/');
    const { document: doc, A } = xEnv.w;
    const explore = () => doc.querySelector('#app .xp-l');
    ok(!explore(), 'Today starts without the directory link');
    const view = doc.querySelector('#app .view');
    function stroke(dx, dy) {
      for (const t of ['touchstart', 'touchend']) {
        const ev = new xEnv.w.Event(t, { bubbles: true });
        ev.touches = t === 'touchstart' ? [{ clientX: 120, clientY: 200 }] : [];
        ev.changedTouches = [{ clientX: 120 + dx, clientY: 200 + dy }];
        view.dispatchEvent(ev);
      }
    }
    stroke(26, 3);
    for (let i = 0; i < 3; i++) stroke(2, 100);
    ok(!explore(), 'three vertical pulls and a short movement do not unlock the directory');
    stroke(1, 110);
    ok(explore() && explore().getAttribute('href') === '#/explore', 'four quick pulls show the directory');
    visit(xEnv, '#/profile');
    ok(doc.querySelector('.phead + .xp-l'), 'You links to the directory immediately under the profile');
    visit(xEnv, '#/');
    ok(explore(), 'the directory stays visible across tabs');
    visit(xEnv, '#/settings/appearance');
    doc.querySelector('[data-a="today-shortcut"]').click();
    doc.querySelector('[data-a="opt-pick"][data-v="explore"]').click();
    visit(xEnv, '#/');
    ok(
      A.S.prefs.todayShortcut === 'explore' && doc.querySelector('.qa > :last-child[href="#/explore"]'),
      'Explore can replace Small deeds'
    );
    const sample = A.items('morning')[0];
    const shared = A.shareText([sample], 'Morning');
    ok(
      shared.includes(sample.ar) && shared.endsWith(A.playLink) && shared.split(A.playLink).length === 2,
      'shared text keeps the dhikr and one app link'
    );
    const fresh = boot('2026-11-28T09:00:00Z', A.S);
    visit(fresh, '#/');
    ok(
      !fresh.w.document.querySelector('.xp-l') && fresh.w.document.querySelector('.qa > :last-child[href="#/explore"]'),
      'a new session keeps the shortcut but resets the directory gesture'
    );
    fresh.w.close();
    visit(xEnv, '#/explore');
    const links = [...xEnv.w.document.querySelectorAll('.xp-i')];
    ok(links.length >= 34, 'the page lists ' + links.length + ' places');
    const dead = links.filter((x) =>
      x.dataset.a
        ? typeof xEnv.w.A.acts[x.dataset.a] !== 'function'
        : typeof xEnv.w.A.V[x.getAttribute('href').slice(2).split('/')[0]] !== 'function'
    );
    ok(!dead.length, 'every place opens: ' + dead.map((x) => x.textContent).join(', '));
    const sArabic = xEnv.w.A.searchAll('kahf').list.map((x) => x.d.t);
    ok(sArabic.includes('Sūrat al-Kahf'), 'search finds Sūrat al-Kahf as a place in the app');
    xEnv.w.close();
  }

  /* 9b. Android: until the island may show over other apps, Today asks once, and one tap opens the permission */
  {
    const oEnv = boot('2026-11-28T09:00:00Z', settled);
    const oA = oEnv.w.A,
      calls = [],
      call0 = oA.N.call;
    let allowed = false;
    oA.N.has = true;
    oA.N.call = function (name) {
      calls.push(name);
      if (name === 'overlayOk') return allowed;
      return call0.apply(this, arguments);
    };
    oA.S.prefs.nudge.on = true;
    visit(oEnv, '#/');
    const card = oEnv.w.document.querySelector('.over-card');
    ok(!!card && !!card.querySelector('[data-a="over-allow"]'), 'Today asks to let the dhikr show over other apps');
    card.querySelector('[data-a="over-allow"]').click();
    ok(
      calls.includes('openOverlay') && oA.S.prefs.nudge.over && oA.overAsked,
      'Allow switches it on and opens Android’s permission'
    );
    allowed = true;
    oEnv.w.__native.onResume();
    ok(!oEnv.w.document.querySelector('.over-card') && !oA.overAsked, 'back with the permission, the card is gone');
    const note = [...oEnv.w.document.querySelectorAll('.sheet')].at(-1);
    ok(!!note && /own notice/.test(note.textContent), 'then the way to silence Android’s own notice is offered');
    ok(oA.S.hints.overNote === 1 && !oA.overNoteDue(), 'and it is offered only once');
    oA.closeSheets();
    visit(oEnv, '#/settings/notifications');
    oEnv.w.document.querySelector('[data-a="over-note"]')?.click();
    ok(calls.includes('openOverlayNote'), 'Settings keeps the switch');
    allowed = false;
    oA.S.hints.overCard = 0;
    visit(oEnv, '#/');
    oEnv.w.document.querySelector('[data-a="over-later"]').click();
    visit(oEnv, '#/');
    ok(!oEnv.w.document.querySelector('.over-card'), '“Not now” is remembered');
    oA.acts.reminders();
    ok(
      !!oEnv.w.document.querySelector('.rem-over [data-a="over-allow"]'),
      'the bell still offers it while the island cannot reach other apps'
    );
    oEnv.w.close();
  }

  /* 10. Reader finger-counting timers stay with the item that scheduled them */
  {
    const fEnv = boot('2026-11-28T07:00:00Z', settled);
    const fA = fEnv.w.A;
    const timers = [];
    const origSetTimeout = fEnv.w.setTimeout;
    fEnv.w.setTimeout = function (fn, ms) {
      if (ms >= 400 && ms <= 600) {
        timers.push(fn);
        return timers.length;
      }
      return origSetTimeout.call(this, fn, ms);
    };
    fA.S.prefs.count = 'fingers';
    fA.S.prefs.autoNext = true;
    visit(fEnv, '#/r/morning/0');
    const paceBtn = fEnv.w.document.querySelector('[data-a="pace-tap"]');
    ok(!!paceBtn, 'fingers mode renders pace circle');
    if (paceBtn && paceBtn._pace && paceBtn._pace.onDone) {
      paceBtn._pace.onDone();
      visit(fEnv, '#/r/morning/1');
      visit(fEnv, '#/r/morning/0');
      timers.splice(0).forEach((fn) => fn());
      ok(fEnv.w.location.hash === '#/r/morning/0', 'returning to a Morning item does not revive its old timer');
      visit(fEnv, '#/r/morning/1');
      const nextPaceBtn = fEnv.w.document.querySelector('[data-a="pace-tap"]');
      ok(!!(nextPaceBtn && nextPaceBtn._pace), 'the next Morning item renders a pace circle');
      if (nextPaceBtn && nextPaceBtn._pace) nextPaceBtn._pace.onDone();
      visit(fEnv, '#/r/evening/0');
      timers.splice(0).forEach((fn) => fn());
      ok(fEnv.w.location.hash === '#/r/evening/0', 'finger-counting timer from Morning does not advance Evening');
    }
    fEnv.w.close();
  }

  /* 11. Learn lp-start starts fresh at step 0; Today break snooze hides usualDone; backup merge preserves cycles */
  {
    const nEnv = boot('2026-11-28T09:00:00Z', settled);
    const nA = nEnv.w.A;
    nA.S.learn.last = { p: 'dhuhr', imam: false, short: false, i: 3, n: 10, at: Date.now() };
    visit(nEnv, '#/learn');
    nA.acts['lp-pick']({ dataset: { p: 'dhuhr' } });
    nA.acts['lp-imam']();
    nA.acts['lp-start']();
    nEnv.w.dispatchEvent(new nEnv.w.Event('hashchange'));
    ok(
      nA.S.learn.last && nA.S.learn.last.i === 0 && nA.S.learn.last.imam === true,
      'lp-start resets to step 0 with chosen options'
    );

    nA.S.profile.gender = 'f';
    nA.S.excused.on = true;
    nA.S.excused.since = '2026-11-20';
    nA.S.excused.habit = { len: 7, gap: 28 };
    ok(/Look for the signs of purity/.test(visit(nEnv, '#/')), 'usualDone prompt renders before snooze');
    nA.acts['cyc-later']();
    ok(!/Look for the signs of purity/.test(visit(nEnv, '#/')), 'tapping Not yet snoozes usualDone prompt for today');

    const freshEnv = boot('2026-11-28T09:00:00Z', {});
    ok(freshEnv.w.A.hasLocalBackupData() === false, 'fresh un-onboarded install hasLocalBackupData() is false');
    freshEnv.w.A.S.notif.enabled = true;
    freshEnv.w.A.S.prefs.tahlil = 100;
    ok(!freshEnv.w.A.hasLocalBackupData(), 'settings touched during setup are not a record to merge a backup with');
    freshEnv.w.A.S.counts['2026-11-28x'] = 1;
    ok(freshEnv.w.A.hasLocalBackupData(), 'a count made before setup is finished is kept safe');
    freshEnv.w.close();

    const backup = JSON.stringify({
      app: 'adhkar',
      state: {
        v: 10,
        profile: { onboarded: true, since: '2026-01-01' },
        counts: {},
        excused: {
          days: { '2026-10-01': 1 },
          cycles: [{ from: '2026-10-01', to: '2026-10-06' }],
          nifas: [{ from: '2026-05-01', to: '2026-06-05' }]
        }
      }
    });
    nA.S.excused.cycles = [{ from: '2026-11-01', to: '2026-11-06' }];
    nA.S.excused.nifas = [];
    nA.importJSON(backup, 'merge');
    ok(
      nA.S.excused.cycles.length === 2 && nA.S.excused.nifas.length === 1,
      'backup merge preserves excused.cycles and excused.nifas'
    );
    ok(nA.V.print().tab === 0 && nA.V.jumuah().tab === 0, 'print and jumuah views preserve active nav tab');
    nEnv.w.close();
  }

  /* 12. Android widgetEvents() checks persisted break history during startup */
  {
    const day = '2026-11-27';
    const state = JSON.parse(JSON.stringify(settled));
    state.profile.gender = 'f';
    state.excused.days[day] = 1;
    state.excused.ended = { [day]: Date.parse(day + 'T13:00:00Z') };
    let queued = JSON.stringify([
      { d: day, p: 'fajr', on: true },
      { d: day, p: 'maghrib', on: true }
    ]);
    const wEnv = boot('2026-11-28T10:00:00Z', state, (win) => {
      win.AndroidBridge = {
        takeWidgetEvents() {
          const out = queued;
          queued = '';
          return out;
        }
      };
    });
    const wA = wEnv.w.A;
    ok(wA.prayerExcused(day, 'fajr'), 'previous-day Fajr before break end is excused');
    ok(!(wA.S.prayed[day] || {}).fajr, 'widgetEvents() refuses to credit an excused previous-day prayer');
    ok(!!(wA.S.prayed[day] || {}).maghrib, 'widgetEvents() credits a previous-day prayer after the break ended');
    const phrase = wA.trkPhrase().id;
    const packet = JSON.stringify({ id: 'device-batch', items: [{ k: 'tap', id: phrase, n: 7, d: wA.today() }] });
    wEnv.w.AndroidBridge.takeTrackerEvents = () => packet;
    const prior = wA.S.tasbih.total || 0;
    wA.drainWidgets();
    wA.drainWidgets();
    ok(wA.S.tasbih.total === prior + 7, 'a held tracker batch is applied only once before native acknowledgement');
    wA.quran.at(151);
    wEnv.w.AndroidBridge.takeShelfEvents = () =>
      JSON.stringify({ id: 'older-page', items: [{ k: 'qp', p: 9, d: wA.today(), at: 1 }] });
    wA.N.shelfEvents();
    wA.N.shelfEvents();
    ok(
      wA.quran.place() === 151 && wA.quran.readToday(9),
      'an older widget event adds the reading but cannot move the reader'
    );
    wEnv.w.close();
  }

  /* 13. v14.0 features: fixed masjid iqāmah, Large & Calm mode, active-recall memorisation, travel banner, moments, family chart */
  {
    const v14 = boot('2026-12-01T10:00:00Z', settled);
    const vA = v14.w.A;

    /* Fixed-time masjid iqāmah + masjid pill */
    vA.S.iqama.on = true;
    vA.S.iqama.masjid = 'Masjid al-Nūr';
    vA.S.iqama.mode = 'fixed';
    vA.S.iqama.fixed.dhuhr = '13:15';
    const d14 = vA.pday('2026-12-01');
    const iqMs = vA.iqamaTime('2026-12-01', 'dhuhr', d14);
    const iqParts = vA.parts(iqMs);
    ok(iqParts.h === 13 && iqParts.min === 15, 'fixed masjid iqāmah resolves to exact 13:15 wall-clock time');
    const salahHtml = visit(v14, '#/salah');
    ok(/Iqāmah/.test(salahHtml), 'Ṣalāh view displays resolved masjid iqāmah time');
    ok(/masjid-pill/.test(salahHtml) && /Masjid al-Nūr/.test(salahHtml), 'Ṣalāh view displays masjid iqāmah pill');

    /* Large & Calm accessibility mode */
    vA.S.prefs.calm = true;
    vA.applyTheme();
    ok(
      v14.w.document.documentElement.getAttribute('data-calm') === '1' &&
        v14.w.document.documentElement.classList.contains('calm'),
      'Large & Calm sets data-calm="1" and stills motion on root'
    );

    /* Active-recall spaced memorisation */
    const firstMorning = vA.items('morning')[0];
    const r1 = vA.memoRate(firstMorning.uid, true);
    ok(
      r1.lvl === 1 && vA.memoKnown(firstMorning.uid) === true,
      'memoRate(solid) schedules spaced review and marks known'
    );
    ok(vA.memoDue(vA.shift(vA.today(), 10)).length >= 1, 'memoDue() surfaces items due for active-recall review');

    /* Daily Sunnah moments & Travel prompt */
    vA.S.travel.on = true;
    vA.S.travel.home = { lat: 6.5244, lng: 3.3792, name: 'Lagos' };
    ok(/Travelling/.test(visit(v14, '#/salah')), 'Ṣalāh surfaces opt-in travel card when away from home');
    vA.S.travel.on = false;
    ok(!/Travelling/.test(visit(v14, '#/salah')), 'Travel suggestions respect the off switch');
    vA.acts.moments();
    ok(
      /Daily moments/.test(v14.w.document.body.textContent) &&
        v14.w.document.querySelectorAll('[data-mom-go]').length >= 7,
      'Daily Sunnah moments sheet opens cleanly with verified collections'
    );

    /* DST-safe civil fixed iqāmah (London spring-forward 2026-03-29: 05:30 civil stays 05:30, not 06:30) */
    const prevLoc = vA.S.loc;
    vA.S.loc = { lat: 51.5074, lng: -0.1278, name: 'London', tz: 'Europe/London' };
    vA.S.iqama.on = true;
    vA.S.iqama.mode = 'fixed';
    vA.S.iqama.fixed.fajr = '05:30';
    const dstMs = vA.iqamaTime('2026-03-29', 'fajr');
    const dstPt = vA.parts(dstMs);
    ok(dstPt.h === 5 && dstPt.min === 30, 'fixed iqāmah resolves true civil clock across London DST spring-forward');
    /* Out-of-window fixed iqāmah falls back to offset, and explicit 0-min offset is honoured */
    vA.S.iqama.fixed.fajr = '01:00';
    vA.S.iqama.fajr = 0;
    const fDay = vA.pday('2026-03-29');
    ok(vA.iqamaTime('2026-03-29', 'fajr', fDay) === fDay.fajr, 'explicit 0-min iqāmah offset is honoured');
    ok(vA.iqamaAt('2026-03-29', 'fajr') === fDay.fajr, 'v-journal iqamaAt uses unified iqamaTime');
    vA.S.loc = prevLoc;

    /* Atomic Ḥifẓ merge preserves newer "Needs practice" rating over older "Solid" */
    const uid = firstMorning.uid;
    vA.S.memo[uid] = { lvl: 0, seen: 2, known: false, next: '2026-12-02', at: 2000 };
    const olderBackup = JSON.parse(vA.exportJSON());
    olderBackup.state.memo[uid] = { lvl: 4, seen: 1, known: true, next: '2027-01-01', at: 1000 };
    vA.importJSON(JSON.stringify(olderBackup), 'merge');
    ok(
      vA.S.memo[uid].known === false && vA.S.memo[uid].next === '2026-12-02',
      'atomic memo merge does not let older solid rating overwrite newer needs-practice'
    );

    /* Encrypted Wi-Fi sync code normalisation handles Arabic-Indic digits & hyphens */
    ok(
      vA.syncCrypto.normCode('٢٣٤٥٦-abcde') === '23456ABCDE',
      'syncCrypto.normCode normalises Arabic-Indic digits and formatting'
    );
    /* validBackup rejects arrays for profile/counts */
    let badSchemaThrew = false;
    try {
      vA.validBackup(JSON.stringify({ app: 'adhkar', state: { v: 10, profile: [], counts: {} } }));
    } catch (e) {
      badSchemaThrew = true;
    }
    ok(badSchemaThrew, 'validBackup rejects array profile/counts');
    /* Fall-back DST fold resolves canonically to earliest occurrence >= prayer time */
    const nyPrev = vA.S.loc;
    vA.S.loc = { lat: 40.7128, lng: -74.006, name: 'New York', tz: 'America/New_York' };
    const foldMs = vA.civilMs('2026-11-01', 1, 30, Date.UTC(2026, 10, 1, 0, 0));
    ok(foldMs === Date.UTC(2026, 10, 1, 5, 30), 'fall-back DST fold resolves canonically to 05:30 UTC (EDT)');
    vA.S.loc = nyPrev;
    /* Guided mode Stop callback fires cleanly on media Stop command */
    let stopFired = false;
    vA.audio.setGuided(true, {
      onStop: function () {
        stopFired = true;
      }
    });
    v14.w.__native.onMediaCmd('stop');
    ok(stopFired && !vA.audio.guided(), 'remote media stop fires guided onStop callback and clears guided mode');

    /* Live interactive 24-hour Answered Duʿāʾ celestial dial */
    const ansHtml = visit(v14, '#/answered');
    ok(
      /data-dl/.test(ansHtml) && /dl-win/.test(ansHtml) && /dl-orbit/.test(ansHtml),
      'Answered Duʿāʾ renders live interactive 24-hour celestial dial'
    );
    const dlRoot = v14.w.document.querySelector('[data-dl]');
    const dlFirst = dlRoot && dlRoot.querySelector('.dl-win');
    if (dlFirst) {
      dlFirst.dispatchEvent(new v14.w.Event('focusin', { bubbles: true }));
      dlFirst.dispatchEvent(new v14.w.MouseEvent('click', { bubbles: true }));
      ok(
        dlRoot.classList.contains('dl-held') && dlFirst.getAttribute('aria-pressed') === 'true',
        'celestial dial pins focused window on click and updates aria-pressed'
      );
      dlFirst.dispatchEvent(new v14.w.MouseEvent('click', { bubbles: true }));
      ok(
        !dlRoot.classList.contains('dl-held') && dlFirst.getAttribute('aria-pressed') === 'false',
        'celestial dial unpins cleanly on second click'
      );
    }

    /* Printable weekly family & children's chart */
    const famHtml = vA.print.sheets('family');
    ok(
      /My Prayers &amp; Adhkār/.test(famHtml) && /fc-box/.test(famHtml),
      'printable weekly family chart renders checkboxes'
    );

    /* My duʿāʾs links directly to the 24-hour Answered Duʿāʾ dial */
    const jrHtml = visit(v14, '#/journal');
    ok(/<a[^>]+href="#\/answered"/.test(jrHtml), 'My duʿāʾs links directly to the 24-hour Answered Duʿāʾ dial');

    /* Navigating between routes resets scroll position to top */
    let lastScroll = null;
    v14.w.scrollTo = (x, y) => {
      lastScroll = [x, y];
    };
    v14.w.document.documentElement.scrollTop = 420;
    /* a new page goes to the top in the next frame, before it paints: run that frame here */
    const raf = v14.w.requestAnimationFrame,
      frame = [];
    v14.w.requestAnimationFrame = (f) => frame.push(f);
    visit(v14, '#/tracker');
    v14.w.requestAnimationFrame = raf;
    frame.forEach((f) => f(0));
    ok(
      v14.w.document.documentElement.scrollTop === 0 && lastScroll && lastScroll[0] === 0 && lastScroll[1] === 0,
      'route switch resets page scroll cleanly to top'
    );

    /* The weather: off until asked for, only for this place and this hour, and the ground keeps its own account */
    const wx = vA.wx,
      told = (o, mm) => {
        const now = Math.floor(v14.w.Date.now() / 1000);
        /* an answer is taken only for a place that was asked about */
        wx.refresh(true);
        v14.w.__native.onWeather(
          JSON.stringify({
            current: Object.assign(
              {
                time: now,
                weather_code: 63,
                temperature_2m: 11,
                cloud_cover: 95,
                wind_speed_10m: 12,
                precipitation: 0.4
              },
              o
            ),
            hourly: { time: mm.map((_, k) => now - (mm.length - k) * 3600), precipitation: mm }
          })
        );
      },
      was = [vA.S.loc, vA.S.prefs.weather];
    v14.w.AndroidBridge = Object.assign({}, v14.w.AndroidBridge, { weather() {} });
    Object.defineProperty(v14.w.document, 'hidden', { value: false, configurable: true });
    vA.S.loc = { lat: 6.5, lng: 3.4, name: 'Lagos', country: 'Nigeria', tz: 'Africa/Lagos' };
    vA.S.prefs.weather = false;
    told({}, [2, 3]);
    ok(wx.now() === null && wx.look(1) === null && wx.say() === '', 'weather stays off until it is switched on');
    vA.S.prefs.weather = true;
    told({}, [2, 3]);
    ok(
      wx.now().kind === 'rain' && wx.now().deep === 2 && /^Rain · 11°$/.test(wx.say()),
      'present rain is read and named'
    );
    ok(
      vA.wx.rainCard().includes(v14.w.DATA.rain.ar) && /Translation/.test(vA.wx.rainCard()),
      'the duʿāʾ for rain shows while it rains'
    );
    ok(
      wx.ground().soak === 1 && wx.ground().pool > 0.2 && wx.ground().snow === 0,
      'hours of rain soak the sand and stand in it'
    );
    const leans = (from) => {
      told({ wind_direction_10m: from }, [2, 3]);
      return [0, 9e3, 21e3, 34e3, 52e3, 77e3].map((ms) => wx.side(ms));
    };
    ok(
      leans(90).every((v) => v > 0.8) &&
        leans(270).every((v) => v > 0.8) &&
        leans(180).every((v) => v >= 0.3 && v < 0.5),
      'rain, cloud and trees go one way whatever the wind, and hardest when it blows across the eye'
    );
    ok(new Set(leans(120).map((v) => v.toFixed(2))).size > 4, 'the wind is never quite steady');
    ok(
      leans(null).every((v) => v > 0.8),
      'a wind of unknown direction has one'
    );
    told({ weather_code: 0, cloud_cover: 5, temperature_2m: 30, wind_speed_10m: 20 }, [4, 0, 0, 0, 0, 0]);
    ok(
      wx.ground().pool === 0 && wx.ground().soak < 0.5 && wx.rainCard() === '',
      'hot sun and wind dry the ground again'
    );
    told({ weather_code: 73, temperature_2m: -4, snow_depth: 0.08 }, [0]);
    ok(wx.ground().snow >= 8 && wx.white(wx.ground()) > 0.95, 'the measured depth of snow lies on the ground');
    const thaw = wx.pass({ soak: 0, pool: 0, snow: 3 }, 0, 0, 6, 5, 0.9, 1);
    ok(thaw.snow < 3 && thaw.soak > 0, 'melting snow wets the sand');
    vA.S.loc = { lat: 51.5, lng: -0.1, name: 'London', country: 'United Kingdom', tz: 'Europe/London' };
    ok(wx.now() === null, 'the weather of one place is never shown over another');
    told({ time: Math.floor(v14.w.Date.now() / 1000) - 3 * 3600 }, [1]);
    ok(wx.now() === null, 'weather three hours old is not shown');
    /* dust is read from the air, never from the cloud; rain and fog come before it */
    const month = v14.w.Date.prototype.getMonth,
      dusty = (dust, code, wind, m) => {
        v14.w.Date.prototype.getMonth = () => m;
        wx.refresh(true);
        v14.w.__native.onWeather(
          JSON.stringify({
            air: { current: { dust } },
            current: {
              time: Math.floor(v14.w.Date.now() / 1000),
              weather_code: code,
              cloud_cover: 5,
              wind_speed_10m: wind,
              temperature_2m: 28
            }
          })
        );
        const n = wx.now();
        return n && n.name;
      };
    /* where the sun gives no Maghrib, the evening is six o'clock at the place, not on the clock of the phone */
    {
      const pday = vA.pday;
      let k = '2027-01-15';
      while (!(vA.hijri(vA.shift(k, 1)).m === 9 && vA.hijri(k).m === 8)) k = vA.shift(k, 1);
      vA.pday = () => ({ maghrib: NaN });
      const told = ['Pacific/Auckland', 'America/Los_Angeles'].map((tz) => {
        vA.S.loc = { lat: 69, lng: 0, name: 'Here', country: '', tz };
        let ms = Date.parse(k + 'T00:00:00Z') - 864e5;
        const at = (h) => {
          let t = ms;
          while (!(vA.keyAt(t) === k && vA.parts(t).h === h)) t += 36e5;
          return vA.isRamadanNow(t);
        };
        return [at(12), at(17), at(18), at(22)].join();
      });
      ok(
        told.every((x) => x === 'false,false,true,true'),
        'Ramaḍān begins with the evening of the place: ' + told.join(' | ')
      );
      vA.pday = pday;
    }
    vA.S.loc = { lat: 12, lng: 8.5, name: 'Kano', country: 'Nigeria', tz: 1 };
    ok(dusty(291, 0, 12, 11) === 'Harmattan', 'winter dust over West Africa is the harmattan');
    ok(!wx.look(1).deck && wx.look(1).clear > 0.5, 'dust pales the sun and hides it behind no cloud');
    ok(
      dusty(291, 0, 12, 5) === 'Dust haze' && dusty(1500, 0, 40, 5) === 'Dust storm',
      'other dust is named for itself'
    );
    ok(
      dusty(291, 63, 12, 11) === 'Rain' && dusty(20, 0, 12, 11) === 'Clear sky',
      'rain and clean air stay what they are'
    );
    v14.w.Date.prototype.getMonth = month;
    const look = v14.w.document.createElement('button');
    look.dataset.k = 'rain';
    vA.acts['wx-try'](look);
    ok(/^Preview · /.test(wx.say()) && wx.rainCard() === '', 'a preview says so, and never claims that it is raining');
    vA.S.loc = was[0];
    /* The storm: told from a seed and the clock, so all of it can be proved here without drawing any */
    const st = wx.storm,
      tell = (seed, strong, thunder, until) => {
        const one = st.make(seed, strong, thunder),
          all = { gusts: new Set(), strikes: new Set() };
        for (let t = 0; t <= until; t += 5) {
          one.till(t);
          one.gusts.forEach((x) => all.gusts.add(x));
          one.strikes.forEach((x) => all.strikes.add(x));
        }
        return { gusts: [...all.gusts], strikes: [...all.strikes] };
      },
      times = (x) =>
        JSON.stringify([x.gusts.map((g) => [g.at, g.much]), x.strikes.map((s) => [s.at, s.ground, s.hits])]);
    ok(
      times(tell(7, 0.8, true, 600)) === times(tell(7, 0.8, true, 600)) &&
        times(tell(7, 0.8, true, 600)) !== times(tell(8, 0.8, true, 600)),
      'one seed tells one storm, and another tells another'
    );
    let most = 0,
      shy = 1e9,
      bolts = 0,
      sheets = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const all = tell(seed * 7919, (seed % 11) / 10, true, 900);
      const hits = all.strikes.flatMap((s) => s.hits.map((h) => h.at)).sort((a, b) => a - b);
      hits.forEach((at, i) => {
        let n = 0;
        for (let k = i; k < hits.length && hits[k] <= at + 1; k++) n++;
        most = Math.max(most, n);
        if (i) shy = Math.min(shy, at - hits[i - 1]);
      });
      bolts += all.strikes.filter((s) => s.ground).length;
      sheets += all.strikes.filter((s) => !s.ground).length;
    }
    ok(most <= 3 && shy >= 0.149, 'never more than three flashes in any one second ' + most + ' ' + shy.toFixed(3));
    ok(bolts > 0 && sheets > bolts * 2, 'most of the light stays in the cloud ' + bolts + ' ' + sheets);
    const kinds = [
      { thunder: true, code: 95, wind: 10, rate: 1 },
      { thunder: true, code: 95, wind: 42, rate: 3 },
      { thunder: true, code: 96, wind: 42, rate: 3 },
      { thunder: true, code: 99, wind: 70, rate: 12 }
    ].map(st.strength);
    ok(
      kinds[0] > 0 && kinds[0] < 0.3 && kinds.every((k, i) => !i || k > kinds[i - 1]) && kinds[3] === 1,
      'a mild storm is a quiet one, and only a severe one is severe ' + kinds
    );
    ok(
      tell(5, 0.22, true, 1800).strikes.length < tell(5, 1, true, 1800).strikes.length,
      'and it flashes less often than a severe one'
    );
    ok(
      !st.strength({ wind: 37 }) && !st.strength({ wind: 10, rate: 20 }) && st.strength({ wind: 60 }) > 0,
      'an ordinary wind, or rain however hard, is no storm'
    );
    const windy = tell(5, st.strength({ wind: 60 }), false, 600);
    ok(windy.gusts.length > 20 && !windy.strikes.length, 'a strong wind alone has gusts and never a flash');
    const gale = st.make(3, 1, true).till(0),
      first = gale.gusts[0].at,
      at = (s, m) => gale.gust(first + s, m || 0);
    ok(
      at(0) === 0 && at(1.6) > at(0.5) && at(1.6) > at(4) && at(4) > 0.3 * at(1.6),
      'a gust gets up quickly and dies away slowly'
    );
    ok(Math.abs(at(1.5) - at(1.5 + 13 / st.PACE, 13)) < 1e-9, 'and crosses the land at its own pace');
    /* no light may jump, and none is ever brighter than whole */
    const lamp = {};
    let peak = 0,
      dark = 0;
    for (let t = 0; t < 120; t += 0.01) {
      const l = gale.till(t).light(t, lamp);
      peak = Math.max(peak, l.sky, l.line);
      if (!l.s) dark++;
    }
    ok(peak > 0.5 && peak <= 1 && dark > 12000 * 0.6, 'the sky is dark for most of a storm ' + peak + ' ' + dark);
    /* a channel keeps to the open sky it is given, comes down to the ground, and turns as real ones do */
    let kept = true,
      turns = 0,
      count = 0;
    const ink = new Float32Array(760 * 48);
    for (let seed = 1; seed < 200; seed++) {
      const c = st.channel(ink, { seed: seed * 104729 }, 150, 40, 300, 60, 260, 3);
      const p = c.path,
        foot = p[p.length - 1];
      if (Math.abs(foot[1] - 300) > 1 || c.n > 760 || p.some((q) => q[0] < 50 || q[0] > 270 || q[1] > 304))
        kept = false;
      for (let i = 2; i < p.length; i++) {
        const a = Math.atan2(p[i - 1][0] - p[i - 2][0], p[i - 1][1] - p[i - 2][1]),
          b = Math.atan2(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        turns += Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
        count++;
      }
    }
    const turn = (turns / count) * 57.3;
    ok(kept, 'a stroke keeps to the open sky and ends at the ground');
    ok(turn > 9 && turn < 24, 'and turns about sixteen degrees from step to step ' + turn.toFixed(1));
    vA.S.prefs.weather = was[1];
    v14.w.close();
  }

  /* The picture of the sky keeps to the sky: its height by season, the far north, the moon, and cloud */
  {
    const at = (iso, lat) => {
        const e = boot(iso, {
          ...settled,
          loc: { lat, lng: 3, name: 'Here', city: 'Here', country: '', src: 'city', tz: 1 },
          prefs: { ...settled.prefs, weather: false }
        });
        e.view = e.w.document.querySelector('[data-sky] .sk-view');
        e.shown = () =>
          [...e.view.querySelectorAll('.sk-stone [data-l]:not(.coat)')]
            .filter((i) => i.style.opacity !== '0')
            .map((i) => i.dataset.l);
        return e;
      },
      noon = at('2026-12-21T11:50:00Z', 69.65),
      late = at('2026-06-21T00:10:00Z', 69.65),
      eve = at('2027-01-11T18:20:00Z', 6.5);
    ok(
      noon.w.A.noonSun(noon.w.Date.now()) < 0 && Math.round(eve.w.A.noonSun(eve.w.Date.now())) === 62,
      'the height of the noon sun follows the season and the place'
    );
    ok(!noon.shown().includes('noon'), 'a polar noon without a sun is drawn in twilight');
    ok(
      !late.shown().includes('night') && !late.view.classList.contains('dark'),
      'a midnight sun is not drawn as night'
    );
    ok(
      /translate3d/.test(eve.view.querySelector('[data-sky-moon]').style.transform) &&
        !!eve.view.querySelector('[data-sky-gleam] path') &&
        eve.view.querySelector('[data-sky-path]').classList.contains('cut'),
      'a young moon shines through cloud, and the line of its way passes behind it'
    );
    ok(eve.shown().includes('set'), 'a clear evening is lit by the set sun');
    const k = eve.w.document.createElement('button');
    k.dataset.k = 'storm';
    eve.w.A.acts['wx-try'](k);
    ok(!eve.shown().includes('set'), 'under a full cover no gold reaches the ground');
    /* rain on the glass and wind in the dust answer a touch, and leave nothing behind them */
    {
      const wx = eve.w.A.wx,
        view = eve.view,
        glass = () => view.querySelectorAll('.wx-run').length;
      ok(!wx.touch(view, 100, 100) && !glass(), 'without animation no drop is left standing on the glass');
      const P = eve.w.Element.prototype,
        was = P.animate,
        ctx = eve.w.HTMLCanvasElement.prototype.getContext,
        ends = [];
      P.animate = () => {
        const a = { playState: 'running' };
        ends.push(a);
        return a;
      };
      const pen = new Proxy({}, { get: (o, n) => (n in o ? o[n] : () => ({ addColorStop() {} })) });
      eve.w.HTMLCanvasElement.prototype.getContext = () => pen;
      Object.defineProperty(view, 'clientHeight', { value: 380, configurable: true });
      Object.defineProperty(view, 'clientWidth', { value: 360, configurable: true });
      ok(wx.touch(view, 100, 100) && glass() === 1, 'a touch on wet glass sets a drop running');
      for (let i = 0; i < 20; i++) wx.run(view);
      ok(glass() <= 6, 'the glass never holds more than six drops');
      ends.forEach((a) => a.onfinish && a.onfinish());
      ok(!glass(), 'a drop that has dried is taken away');
      eve.w.HTMLCanvasElement.prototype.getContext = ctx;
      k.dataset.k = 'dust';
      eve.w.A.acts['wx-try'](k);
      ok(!!view.querySelector('.wx-dust .wx-haze') && !view.querySelector('canvas.wx-run'), 'dust hangs in one sheet');
      ok(wx.touch(view, 100, 100) && !wx.touch(view, 100, 100), 'a touch in dust raises one gust at a time');
      k.dataset.k = 'fog';
      eve.w.A.acts['wx-try'](k);
      ok(!wx.touch(view, 100, 100) && !view.querySelector('.wx-dust, .wx-gust'), 'fog is left as it was');
      if (was) P.animate = was;
      else delete P.animate;
    }
    [noon, late, eve].forEach((e) => {
      ok(!e.errors.length, 'the sky is drawn without an error ' + e.errors.join(' '));
      e.w.close();
    });
  }

  /* Phase 1 & 2 hardening regressions: i18n Clear collision & plurals, Türkiye standard ʿAṣr, pre-Fajr break end,
     sane() array sanitization, Mid-Shaʿbān timing, and no orphaned ḍaʿīf r-iftar2 */
  {
    const ar = boot('2026-12-20T10:00:00Z', { ...settled, prefs: { ...settled.prefs, lang: 'ar' } }),
      arA = ar.w.A;
    ok(
      arA.T('Clear sky') === 'صحو' && arA.T('Clear') === 'مسح',
      'Arabic Clear sky (صحو) and Clear button (مسح) stay distinct'
    );
    ok(
      arA.plural(8, 'rakʿah') === '٨ ركعات' && arA.T('Step 2 of 10') === 'الخطوة ٢ من ١٠',
      'Arabic plurals and Step pattern translate cleanly'
    );
    ok(!ar.w.DATA.items['r-iftar2'], 'orphaned ḍaʿīf r-iftar2 is not shipped in DATA.items');
    ar.w.close();

    const tr = boot('2026-12-20T10:00:00Z', settled),
      trA = tr.w.A;
    trA.setLocation(
      { name: 'Istanbul', country: 'Türkiye', cc: 'TR', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
      true
    );
    ok(trA.S.calc.method === 'turkey' && trA.S.calc.asr === 'std', 'Türkiye auto-selects Diyanet standard ʿAṣr');
    const pre = trA.pday('2026-12-20').fajr - 1800000;
    trA.S.excused.days['2026-12-20'] = 1;
    trA.S.excused.ended = { '2026-12-20': pre };
    ok(trA.fastExcused('2026-12-20') === false, 'ending a break before Fajr allows fasting that day');
    const bad = trA.readBackup(
      JSON.stringify({
        app: 'adhkar',
        state: {
          v: 10,
          profile: { onboarded: true },
          counts: {},
          saved: ['morning:1', 42, null, 'bad'],
          tasbih: { custom: [null, { id: 'ok', ar: 'ذكر', tr: 'dhikr' }, { id: 'bad', ar: 9 }] }
        }
      })
    );
    ok(
      bad.saved.length === 1 && bad.tasbih.custom.length === 1 && bad.tasbih.custom[0].id === 'ok',
      'sane() strips malformed saved and tasbih.custom entries from damaged backups'
    );
    /* v14.19.0: Smart & Discover Today shortcut stability + repeated travel dismissal suppression */
    trA.S.prefs.todayShortcut = 'smart';
    const smFri = boot(
      '2026-12-18T10:00:00Z',
      Object.assign({}, settled, { prefs: Object.assign({}, settled.prefs, { todayShortcut: 'smart' }) })
    );
    const smHtml = visit(smFri, '#/');
    ok(/Al-Kahf|Kahf/.test(smHtml) && !smFri.errors.length, 'Smart shortcut surfaces Al-Kahf cleanly on Friday');
    smFri.w.close();

    const disEnv = boot(
      '2026-12-16T10:00:00Z',
      Object.assign({}, settled, { prefs: Object.assign({}, settled.prefs, { todayShortcut: 'discover' }) })
    );
    visit(disEnv, '#/');
    const tileOf = (doc) => {
      const el = doc.querySelector('.desk-row .qa > :last-child');
      return el ? el.textContent.trim() + '|' + (el.getAttribute('href') || el.dataset.a || '') : '';
    };
    const dis1 = tileOf(disEnv.w.document);
    visit(disEnv, '#/adhkar');
    visit(disEnv, '#/');
    const dis2 = tileOf(disEnv.w.document);
    ok(
      dis1.length > 3 && !disEnv.errors.length && dis1 === dis2,
      'Discover shortcut is deterministic within the same day'
    );
    disEnv.w.close();

    trA.S.travel = {
      on: true,
      km: 80,
      home: { name: 'Lagos', lat: 6.5244, lng: 3.3792 },
      day: '',
      dismissed: '',
      dismissCount: 3,
      dismissPlace: 'Istanbul'
    };
    const salahQuiet = visit(tr, '#/salah');
    ok(!/Travelling\?/.test(salahQuiet), 'repeated Not travelling today dismissals quiet automatic travel resurfacing');
    tr.w.close();
  }
}

/* 14.20.0: what the widgets do with a session or a fast, the fasting day, the night's rail, the welcome's stage, a bend
   in the screen, and times that keep whole */
{
  const calls = [];
  let shelf = [];
  const env = boot('2026-12-24T12:00:00Z', settled, (w) => {
      w.AndroidBridge = new Proxy(
        {},
        {
          get: (o, n) =>
            typeof n === 'string'
              ? (...a) => {
                  calls.push([n, ...a]);
                  if (n === 'takeShelfEvents') return JSON.stringify(shelf);
                  return n === 'has' ? true : null;
                }
              : undefined
        }
      );
    }),
    a = env.w.A,
    S = a.S,
    k = a.today(),
    first = a.items('morning')[0];
  visit(env, '#/');
  const take = (...ev) => {
    shelf = ev;
    const n = a.N.shelfEvents();
    shelf = [];
    return n;
  };
  const was = a.cnt(k, 'morning', first.id);
  ok(
    take({ k: 'cnt', d: k, ck: 'morning', id: first.id, n: 1 }) === 1 &&
      a.cnt(k, 'morning', first.id) === Math.min(first.target, was + 1),
    'a count made on the widget reaches the session'
  );
  take({ k: 'cnt', d: k, ck: 'morning', id: first.id, n: 9999 });
  ok(a.cnt(k, 'morning', first.id) === first.target, 'and never passes the number narrated');
  take({ k: 'cnt', d: k, ck: 'morning', id: first.id, n: -9999 });
  ok(a.cnt(k, 'morning', first.id) === 0, 'nor falls below none');
  ok(
    take(
      { k: 'cnt', d: a.shift(k, 1), ck: 'morning', id: first.id, n: 1 },
      { k: 'cnt', d: k, ck: 'nowhere', id: first.id, n: 1 },
      { k: 'cnt', d: 'x', ck: 'morning', id: first.id, n: 1 },
      null
    ) === 0,
    'tomorrow, an unknown session and a broken line are left alone'
  );
  const later = a.shift(k, 4);
  take({ k: 'fast', d: later, on: 1 });
  ok(S.fastPlan[later] === 'sunnah' && !S.fasts[later], 'a fast marked ahead on the widget is planned, not kept');
  take({ k: 'fast', d: later, on: 0 });
  ok(!S.fastPlan[later], 'and can be taken back');
  let eid = k;
  while (!a.noFastDay(a.hijri(eid))) eid = a.shift(eid, 1);
  ok(take({ k: 'fast', d: eid, on: 1 }) === 0 && !(S.fastPlan || {})[eid], 'no fast can be set on a day of ʿĪd');

  /* the fasting day, from the evening before to its end */
  const t = a.pday(k);
  S.fasts[k] = 'sunnah';
  const at = (ms) => (a.fastDay(ms) || {}).k || '';
  ok(at(t.fajr - 3600000) === 'suhur', 'before Fajr the day of a fast is at suḥūr');
  ok(at(t.dhuhr) === 'fast' && a.fastDay(t.dhuhr).at === t.maghrib, 'then the fast, to Maghrib');
  ok(at(t.maghrib + 60000) === 'done' && at(t.isha + 60000) === '', 'then its close, and nothing after ʿIshāʾ');
  delete S.fasts[k];
  ok(!at(t.dhuhr), 'a day without a fast has no card');

  /* the night: each part on the rail, and the moon at the moment itself */
  visit(env, '#/night');
  const doc = env.w.document;
  ok(
    doc.querySelectorAll('#ntl .st').length === 5 && !doc.querySelector('#ntl .now'),
    'by day the night waits, unlit, with its five marks'
  );
  /* times keep whole where a line breaks */
  ok((a.span(t.fajr, t.sunrise).match(/<span>/g) || []).length === 2, 'each end of a span of time is kept whole');

  /* a bend in the screen */
  const root = doc.documentElement,
    bend = env.w.__native.onFold;
  bend({ x: 420, y: 0, w: 0, h: 700, half: true, gap: false });
  ok(
    root.classList.contains('fold-v') && root.style.getPropertyValue('--fx') === '420px',
    'half open like a book: two pages'
  );
  bend({ x: 0, y: 420, w: 700, h: 0, half: true, gap: false });
  ok(root.classList.contains('fold-h') && !root.classList.contains('fold-v'), 'stood on a table: above and below');
  bend({ x: 420, y: 0, w: 0, h: 700, half: false, gap: false });
  ok(!root.classList.contains('fold-v') && !root.classList.contains('fold-h'), 'flat and without a gap: one page');
  bend({ x: 420, y: 0, w: 24, h: 700, half: false, gap: true });
  ok(root.classList.contains('fold-v'), 'two screens with a gap: two pages');
  bend(null);
  ok(!root.classList.contains('fold-v') && !root.style.getPropertyValue('--fx'), 'and nothing is left behind');

  /* a look for the widgets of their own */
  S.prefs.wTheme = 'light';
  ok(
    a.readBackup(JSON.stringify({ app: 'adhkar', state: S })).prefs.wTheme === 'light',
    'the widgets keep their own look'
  );
  ok(
    a.readBackup(JSON.stringify({ app: 'adhkar', state: { ...S, prefs: { ...S.prefs, wTheme: 'nonsense' } } })).prefs
      .wTheme === 'app',
    'an unknown look falls back to the app’s'
  );
  ok(!env.errors.length, 'no page error along the way ' + env.errors.join(' ').slice(0, 300));
  env.w.close();

  const night = boot('2026-12-24T23:40:00Z', settled),
    nt = night.w.A.pday(night.w.A.now().nightKey);
  visit(night, '#/night');
  const nd = night.w.document,
    row = nd.querySelector('#ntl .st.on'),
    p = row && parseFloat(row.style.getPropertyValue('--p'));
  ok(
    nd.querySelectorAll('#ntl .now').length === 1 && row.contains(nd.querySelector('#ntl .now')) && p > 0 && p < 1,
    'by night the moon stands on the part that is passing'
  );
  ok(nd.querySelectorAll('#ntl .st.past').length >= 2 && nt.maghrib < nt.nextFajr, 'and what has passed is lit');
  night.w.close();

  const fresh = boot('2026-12-24T12:00:00Z', null);
  visit(fresh, '#/welcome');
  ok(!!fresh.w.document.querySelector('body > .ob-scene .sk-view'), 'the welcome stands under one sky');
  fresh.w.A.acts['ob-next']();
  ok(
    fresh.w.document.querySelectorAll('body > .ob-scene').length === 1 && !fresh.errors.length,
    'and it is the same sky at the next step ' + fresh.errors.join(' ').slice(0, 300)
  );
  fresh.w.close();
}

/* 14.20.1: what the audit found */
{
  const env = boot('2026-12-25T12:00:00Z', settled),
    a = env.w.A,
    S = a.S,
    kept = {
      prefs: { wearSync: true, duaLive: true, shareOffer: { k: 1 } },
      jumuah: { kahf: { page: 297, verse: 20, rec: 'x', rate: 1.25, rep: 3, hint: 1, last: 5 } },
      iqama: { at: 7 }
    },
    back = a.readBackup(
      JSON.stringify({
        app: 'adhkar',
        state: {
          ...S,
          prefs: { ...S.prefs, ...kept.prefs },
          jumuah: { ...S.jumuah, ...kept.jumuah },
          iqama: { ...S.iqama, ...kept.iqama }
        }
      })
    );
  ok(
    back.prefs.wearSync === true && back.prefs.duaLive === true && back.prefs.shareOffer.k === 1,
    'the watch link, the duʿāʾ pill and the share offers are kept from one opening to the next'
  );
  ok(
    back.jumuah.kahf.rate === 1.25 &&
      back.jumuah.kahf.rep === 3 &&
      back.jumuah.kahf.verse === 20 &&
      back.iqama.at === 7,
    'and so are the place in al-Kahf, its voice, and the iqāmah'
  );

  /* a phrase of one's own, counted and then removed (confirm before deleting) */
  S.tasbih.custom = [{ id: 'cx', tr: 'Mine', ar: '', en: '', n: 0 }];
  visit(env, '#/tracker/cx');
  S.tasbih.live = 12;
  a.acts['trk-custom']();
  env.w.document.querySelector('[data-del="cx"]').click();
  ok(S.tasbih.custom.length === 1, 'tapping delete on a custom phrase asks before deleting');
  env.w.document.querySelector('.sheet:not(.out) [data-ok]').click();
  ok(
    S.tasbih.cur === 'subhanallah' && !S.tasbih.live && !S.tasbih.custom.length,
    'its count does not pass to the next phrase when it is removed'
  );

  /* times of the forenoon move while the page is open */
  const dp = a.V.duha([]),
    box = env.w.document.createElement('div');
  box.innerHTML = dp.html;
  dp.tick(box);
  ok(!!box.querySelector('[data-duha-now]').textContent, 'the forenoon page keeps its own time');
  ok(!env.errors.length, 'no page error along the way ' + env.errors.join(' ').slice(0, 300));
  env.w.close();

  /* a break that ended before Fajr leaves that day's fast to her; one that ended after it does not */
  const day = '2027-02-15',
    sister = (hour) => {
      const st = JSON.parse(JSON.stringify(settled));
      st.profile.gender = 'f';
      st.excused = { ...st.excused, on: false, since: null, days: { [day]: 1 }, ended: { [day]: Date.parse(hour) } };
      return boot('2027-02-15T12:30:00Z', st);
    },
    early = sister('2027-02-15T03:00:00Z'),
    late = sister('2027-02-15T10:00:00Z');
  ok(early.w.A.isRamadan(day) && early.w.A.isExcused(day), 'a day of Ramaḍān on which a break ended');
  visit(early, '#/ramadan');
  visit(late, '#/ramadan');
  early.w.A.acts['rm-fast']();
  late.w.A.acts['rm-fast']();
  ok(early.w.A.S.fasts[day] === 'ramadan', 'pure before Fajr: the day can be fasted and logged');
  ok(!late.w.A.S.fasts[day], 'pure after Fajr: the day is still one of the break');
  early.w.close();
  late.w.close();

  /* and while a break goes on, no fast is suggested for the days ahead */
  const onBreak = JSON.parse(JSON.stringify(settled));
  onBreak.profile.gender = 'f';
  onBreak.excused = { ...onBreak.excused, on: true, since: '2026-12-22' };
  const brk = boot('2026-12-23T18:30:00Z', onBreak); /* the eve of a Thursday */
  ok(!/href="#\/calendar"[^>]*>(?:(?!<\/a>).)*tomorrow/i.test(visit(brk, '#/')), 'no fast is suggested on a break');
  /* a backup never turns on the link with the watch */
  const bk = JSON.parse(JSON.stringify(settled));
  bk.prefs.wearSync = true;
  brk.w.A.importJSON(JSON.stringify({ app: 'adhkar', state: bk }));
  ok(brk.w.A.S.prefs.wearSync === false, 'the watch link is asked for on each device');
  brk.w.close();

  /* the evening adhkār said after midnight, while their window is open, are that evening's */
  const mid = boot('2027-06-20T23:05:00Z', settled),
    M = mid.w.A;
  ok(M.today() === '2027-06-21' && M.adhkarGate('evening').open, 'after midnight in June the evening is still open');
  ok(M.sessionDay('evening') === '2027-06-20' && M.sessionDay('morning') === '2027-06-21', 'and it is last evening');
  M.openReader('evening', 0);
  ok(M.S.last.d === '2027-06-20', 'so what is read is counted for it');
  M.closeReader(true);
  ok(!mid.errors.length, 'no page error along the way ' + mid.errors.join(' ').slice(0, 300));
  mid.w.close();

  /* on a Friday the next prayer is named as it is in the list */
  const fr = boot('2026-12-25T10:00:00Z', settled);
  ok(/ptc-nm"><b>Jumuʿah</.test(visit(fr, '#/salah')), 'the next prayer of a Friday noon is Jumuʿah');
  fr.w.close();

  /* in the tray, the computer's page is kept up while it recites and let go at once when nothing begins */
  const tray = boot('2026-12-25T07:30:00Z', settled),
    T = tray.w.A,
    held = [];
  tray.w.ADHKAR_DESKTOP = true;
  T.N.has = true;
  T.audio.ok = () => true;
  T.audio.missing = () => [];
  T.N.call = (n, v) => (n === 'audioSession' && held.push(v), undefined);
  T.S.notif.enabled = true;
  T.S.notif.morning.on = true;
  T.S.prefs.recite.morning.mode = 'off';
  T.recite.due('morning');
  ok(held.join() === 'false', 'nothing to recite: the page rests again ' + held);
  held.length = 0;
  T.S.prefs.recite.morning.mode = 'voice';
  T.recite.due('morning');
  ok(held.join() === 'true', 'it is kept up while it recites ' + held);
  tray.w.__native.onAudioEnd();
  ok(held.join() === 'true,false', 'and rests when it is done ' + held);
  tray.w.close();
}

/* ---------- the days worth sharing, and the phone's own pages (smoke otherwise sees the wide layout) ---------- */
{
  const e = boot('2026-12-28T09:00:00Z', settled),
    { A } = e.w,
    S = A.S,
    doc = e.w.document;
  S.notif.enabled = true;
  const seen = {},
    len = A.ramadanInfo().len;
  for (let i = 0; i < 355; i++) {
    const k = A.shift(A.today(), i),
      id = A.dayCard(k),
      t = A.pday(k),
      rs = A.cardRing(k, t, true);
    if (id) (seen[id] = seen[id] || []).push(k);
    if (id) {
      const c = A.cardFor(id, k);
      ok(
        !!(c && c.title && c.head && /play\.google\.com/.test(c.text())),
        'card ' + id + ' has its words and the link'
      );
    }
    for (const r of rs)
      ok(
        r.at > t.fajr &&
          r.at < t.maghrib + 3600000 &&
          r.r === (/^g-/.test(r.c) ? '#/greet/' + r.c.slice(2) : '#/share/' + r.c),
        'reminder of ' + r.id + ' on its day'
      );
  }
  for (let n = 0; n < len; n++)
    ok(seen['rm-' + n] && seen['rm-' + n].length === 1, 'Ramaḍān card ' + (n + 1) + ' has one day');
  ['rm-30', 'rm-31', 'ten', 'arafahEve', 'arafah', 'adha', 'tashriq', 'muharram', 'ashura', 'shaban'].forEach((id) =>
    ok(seen[id] && seen[id].length === 1, 'one day in the year for ' + id)
  );
  ok(A.hijri(seen.arafah[0]).d === 9 && A.hijri(seen.arafah[0]).m === 12, 'ʿArafah on the ninth of Dhū al-Ḥijjah');
  const nights = [];
  for (let i = 0; i < len + 3; i++) {
    const r = A.cardRing(A.shift(A.ramadanInfo().start, i - 1), A.pday(A.shift(A.ramadanInfo().start, i - 1)));
    nights.push(...r.map((x) => x.c));
  }
  ok(new Set(nights).size === nights.length, 'no card is brought twice in the month ' + nights.join());
  ok(nights.includes('g-ramadan'), 'the month begins with its greeting');
  for (let n = 1; n < len; n++) ok(nights.includes('rm-' + n), 'Ramaḍān card ' + (n + 1) + ' is brought');
  /* the great days greet by name, once, on their own day */
  const days = { fitr: 0, adha: 0, arafah: 0, ramadan: 0 };
  for (let i = 0; i < 355; i++) {
    const id = A.greetDay(A.shift(A.today(), i));
    if (id in days) days[id]++;
  }
  ok(
    Object.values(days).every((n) => n === 1),
    'each great day once a year ' + JSON.stringify(days)
  );
  ok(A.greetDay('2027-01-01') === 'jumuah', 'and every Friday');
  ok(A.greetDue() === '', 'an ordinary Monday greets nobody');
  for (const id of ['fitr', 'adha', 'arafah', 'ramadan', 'jumuah']) {
    A.greet(id);
    const sh = doc.querySelector('.sheet.greet:not(.out)');
    ok(!!sh && sh.querySelectorAll('.sh-foot .btn, .sh-foot .ib').length >= 2, 'the greeting of ' + id + ' opens');
    ok(
      /[\u0600-\u06ff]/.test(A.greetCard(id).text()) && /play\.google/.test(A.greetCard(id).text()),
      'and can be sent'
    );
    sh.querySelector('[data-a="sheet-close"]').click();
  }
  S.notif.cards.on = false;
  ok(A.cardRings(200).length === 0, 'switched off, none is sent');
  S.notif.cards.on = true;
  ok(A.cardRings(60).length > 10, 'the phone holds the weeks ahead');
  ok(A.cardFor('nothing') === null && A.cardFor('constructor') === null, 'an unknown card is no card');
  Object.defineProperty(doc, 'fonts', { value: { ready: new Promise(() => {}) }, configurable: true });
  A.openDayCard('arafah');
  ok(!!doc.querySelector('.sheet.ample .shareprev'), 'a card opens on its sheet');
  e.w.close();

  const p = boot('2026-12-27T09:00:00Z', settled),
    B = p.w.A,
    d = p.w.document;
  B.roomy = () => false;
  B.S.notif.enabled = true;
  ['profile', 'settings', 'quran/progress', 'settings/notifications', ''].forEach((r) => {
    for (const lang of ['en', 'ar']) {
      B.S.prefs.lang = lang;
      p.w.location.hash = '#/' + r;
      B.render();
      ok(d.querySelector('#app, main, .view').textContent.length > 80, 'the phone’s ' + (r || 'today') + ' in ' + lang);
      ok(!/undefined|NaN|\[object/.test(d.body.textContent), 'and nothing broken in it');
    }
  });
  B.S.prefs.lang = 'en';
  p.w.location.hash = '#/profile';
  B.render();
  ok(
    !!d.querySelector('.yo-h') && d.querySelectorAll('.yo-m').length === B.BADGES.length,
    'the phone’s profile has every achievement'
  );
  B.N.has = true;
  p.w.location.hash = '#/settings/notifications';
  B.render();
  const sw = d.querySelector('[data-k="cards"]');
  ok(!!sw, 'the cards have their switch');
  sw.click();
  ok(B.S.notif.cards.on === false, 'and it turns');
  ok(
    !p.errors.filter((x) => !/getContext|not implemented/i.test(x)).length,
    'no page error ' + p.errors.join(' ').slice(0, 300)
  );
  p.w.close();
}

/* Arabic mode never shows transliteration (even when S.prefs.tr is true), and keeps the stored English choice */
{
  const TR_DIACRITIC = /[ʿʾāīūḥṣḍṭẓĀĪŪḤṢḌṬẒ]/;
  const TR_SEL = '.tx-tr, .rd-tr, .rm-tr, .rain-tr, .pp-tr, .trk-phrase .tr';
  const visText = (el) => {
    if (!el) return '';
    let out = '';
    for (const n of el.childNodes) {
      if (n.nodeType === 3) out += ' ' + n.nodeValue;
      else if (n.nodeType === 1) {
        const tag = n.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG') continue;
        if (n.hidden || (n.style && n.style.display === 'none')) continue;
        out += visText(n);
      }
    }
    return out;
  };
  const arState = JSON.parse(JSON.stringify(settled));
  arState.profile.name = 'أحمد';
  arState.prefs.lang = 'ar';
  arState.prefs.tr = true;
  arState.prefs.en = true;
  arState.tasbih = {
    cur: 'subhanallah',
    target: 33,
    live: 5,
    total: 120,
    days: { '2027-03-05': 40 },
    per: { subhanallah: 100, c1: 20 },
    pd: { '2027-03-05': { subhanallah: 40, c1: 10 } },
    log: [
      { t: new Date('2027-03-05T09:00:00Z').getTime(), id: 'subhanallah', n: 33 },
      { t: new Date('2027-03-05T08:50:00Z').getTime(), id: 'c1', n: 10 }
    ],
    custom: [{ id: 'c1', tr: 'Yā Ḥayyu yā Qayyūm', ar: 'يَا حَيُّ يَا قَيُّومُ', en: '', n: 0 }]
  };
  let lastSync = null;
  const arEnv = boot('2027-03-05T09:00:00Z', arState, (w) => {
    w.AndroidBridge = {
      sync(j) {
        lastSync = JSON.parse(j);
      }
    };
  });
  const w = arEnv.w,
    A = w.A,
    doc = w.document;
  A.S.prefs.tr = true;
  A.S.prefs.en = true;
  ok(A.ar() === true && A.showTr() === false, 'A.showTr() is false in Arabic even with S.prefs.tr === true');
  ok(A.showEn() === false, 'the English translation never shows in Arabic, whatever was stored');

  const arRoutes = [
    '#/',
    '#/adhkar',
    '#/c/morning',
    '#/c/salah/fajr',
    '#/c/ramadan',
    '#/r/morning/0',
    '#/r/morning/1',
    '#/r/ramadan/4',
    '#/journal',
    '#/answered',
    '#/deeds',
    '#/tracker',
    '#/tasbih',
    '#/insights/tracker',
    '#/quran',
    '#/salah',
    '#/explore',
    '#/learn',
    '#/learn/fajr',
    '#/ramadan',
    '#/settings',
    '#/settings/reading',
    '#/print',
    '#/profile',
    '#/friday',
    '#/travel',
    '#/reminders',
    '#/quran/khatm',
    '#/quran/progress',
    '#/c/evening',
    '#/c/sleep',
    '#/r/evening/3',
    '#/r/sleep/2'
  ];
  for (const r of arRoutes) {
    A.rev++;
    w.location.hash = r;
    A.render();
    const root = r.startsWith('#/r/') ? doc.querySelector('.reader') : doc.getElementById('app');
    if (r.startsWith('#/r/') && root) A.localize(root);
    const trEls = root ? root.querySelectorAll(TR_SEL) : [];
    ok(trEls.length === 0, 'no transliteration element on Arabic ' + r);
    const txt = visText(root);
    const hits = txt.match(/[^\s]*[ʿʾāīūḥṣḍṭẓĀĪŪḤṢḌṬẒ][^\s]*/g);
    ok(!hits, 'no Latin transliteration diacritics on Arabic ' + r + (hits ? ': ' + hits.slice(0, 5).join(', ') : ''));
    const eng = txt.match(/[A-Za-z’'`]+(?:[ ,;:.]+[A-Za-z’'`]+){2,}/g);
    ok(!eng, 'no English sentence on Arabic ' + r + (eng ? ': ' + eng.slice(0, 3).join(' | ') : ''));
  }

  /* the banner and the answered times of the great days and nights speak Arabic too */
  for (const [d, eve] of [
    ['2027-02-07', true],
    ['2027-02-15', false],
    ['2027-02-28', true],
    ['2027-03-01', true],
    ['2027-03-08', true],
    ['2027-03-09', true],
    ['2027-05-08', false],
    ['2027-05-14', true],
    ['2027-05-15', false],
    ['2027-06-14', true],
    ['2027-03-04', true]
  ]) {
    const box = doc.createElement('div');
    box.innerHTML = A.occasion(d, eve)
      .map((o) => '<p>' + A.esc(o.t) + '</p><p>' + A.esc(o.d) + '</p>')
      .join('');
    A.localize(box);
    const left = visText(box).match(/[A-Za-zʿʾāīūḥṣḍṭẓĀĪŪḤṢḌṬẒ]{3,}[^<]*/);
    ok(!left, 'the banner of ' + d + ' is all Arabic' + (left ? ': ' + left[0] : ''));
  }

  /* Reading sheet hides the transliteration toggle in Arabic */
  w.location.hash = '#/r/morning/0';
  A.render();
  A.acts['rd-menu']();
  const rdSh = doc.querySelector('.sheet');
  if (rdSh) A.localize(rdSh);
  ok(
    !!rdSh && !rdSh.querySelector('[data-k="tr"], [data-k="en"]') && !visText(rdSh).includes('النطق'),
    'Reading sheet hides Transliteration in Arabic'
  );
  A.closeSheets();

  /* Settings -> Reading and wide-profile Reading summary omit transliteration in Arabic */
  w.location.hash = '#/settings/reading';
  A.render();
  ok(
    !doc.querySelector('[data-k="tr"], [data-k="en"]') && !visText(doc.getElementById('app')).includes('النطق'),
    'Settings -> Reading hides Transliteration in Arabic'
  );
  const oldRoomy = A.roomy;
  A.roomy = () => true;
  A.rev++;
  w.location.hash = '#/profile';
  A.render();
  ok(
    !visText(doc.getElementById('app')).includes('النطق'),
    'wide profile Reading summary omits transliteration in Arabic'
  );
  A.roomy = oldRoomy;

  /* Custom tracker phrase sheet asks for Arabic dhikr, not transliteration, and tracker never falls back to p.tr */
  A.S.tasbih.cur = 'c1';
  A.rev++;
  w.location.hash = '#/tracker';
  A.render();
  ok(!doc.querySelector('.trk-phrase .tr'), 'Arabic tracker never falls back to p.tr even when S.prefs.en is true');
  A.acts['trk-custom']();
  const trkSh = doc.querySelector('.sheet');
  if (trkSh) A.localize(trkSh);
  ok(
    !!trkSh && !trkSh.querySelector('#cTr') && !visText(trkSh).includes('النطق') && !TR_DIACRITIC.test(visText(trkSh)),
    'Arabic custom phrase sheet omits transliteration field'
  );
  A.closeSheets();

  /* Share text and rain card omit transliteration in Arabic */
  const shTxt = A.shareText([A.items('morning')[0]], 'Morning');
  ok(!TR_DIACRITIC.test(shTxt), 'Arabic shareText carries no transliteration');
  ok(!shTxt.includes('“'), 'Arabic shareText carries no translation');
  A.wx.now = () => ({ kind: 'rain', demo: false, name: 'Rain', temp: 20 });
  const rainHtml = A.wx.rainCard();
  ok(
    !rainHtml.includes('rain-tr') && !rainHtml.includes('rain-en') && !TR_DIACRITIC.test(rainHtml),
    'Arabic rainCard carries no transliteration'
  );

  /* Native sync payloads strip tr in Arabic */
  const ts = A.trkSync();
  ok(
    ts.tr === '' && ts.all.every((x) => x.tr === '') && ts.goals.every((x) => x.tr === ''),
    'trkSync sends empty tr in Arabic'
  );
  A.N.sync(true);
  ok(
    lastSync && lastSync.nudge && lastSync.nudge.phrases.every((x) => x.tr === ''),
    'native sync nudge phrases send empty tr in Arabic'
  );

  /* Stored S.prefs.tr is preserved across language switch */
  A.S.prefs.lang = 'en';
  A.applyLang();
  ok(A.showTr() === true, 'switching back to English restores transliteration when S.prefs.tr was true');
  A.S.prefs.tr = false;
  ok(A.showTr() === false, 'turning S.prefs.tr off in English disables A.showTr()');
  A.S.prefs.lang = 'ar';
  A.applyLang();
  A.S.prefs.lang = 'en';
  A.applyLang();
  ok(A.S.prefs.tr === false && A.showTr() === false, 'a stored false S.prefs.tr survives English -> Arabic -> English');
  arEnv.w.close();

  /* English mode still renders transliteration across reader, sheets, settings, Ramaḍān, rain card and share text */
  const enState = JSON.parse(JSON.stringify(settled));
  enState.prefs.lang = 'en';
  enState.prefs.tr = true;
  enState.prefs.en = true;
  const enEnv = boot('2027-03-05T09:00:00Z', enState);
  const ew = enEnv.w,
    eA = ew.A,
    edoc = ew.document;
  ok(eA.showTr() === true, 'A.showTr() is true in English by default');
  ew.location.hash = '#/r/morning/0';
  eA.render();
  ok(!!edoc.querySelector('.reader .tx-tr'), 'English reader renders transliteration');
  eA.acts['rd-menu']();
  ok(!!edoc.querySelector('.sheet [data-k="tr"]'), 'English Reading sheet keeps Transliteration toggle');
  eA.closeSheets();
  ew.location.hash = '#/settings/reading';
  eA.render();
  ok(!!edoc.querySelector('[data-k="tr"]'), 'English Settings -> Reading keeps Transliteration toggle');
  ew.location.hash = '#/ramadan';
  eA.render();
  ok(!!edoc.querySelector('.rm-tr'), 'English Ramaḍān last-ten card keeps transliteration');
  eA.wx.now = () => ({ kind: 'rain', demo: false, name: 'Rain', temp: 20 });
  ok(eA.wx.rainCard().includes('rain-tr'), 'English rainCard keeps transliteration');
  ok(
    eA.shareText([eA.items('morning')[0]], 'Morning').includes(eA.items('morning')[0].tr),
    'English shareText keeps transliteration'
  );

  /* Pruning & micro-interactions checks */
  ew.location.hash = '#/tracker';
  eA.render();
  ok(!edoc.querySelector('.trk-this'), 'Tracker omits duplicate this-phrase row when phrase is a Sunnah goal');
  eA.acts['trk-pick']({ dataset: { id: 'alhamdulillah' } });
  ok(!!edoc.querySelector('.trk-this'), 'Tracker shows this-phrase row for phrases outside the daily Sunnah goals');

  ew.location.hash = '#/jumuah';
  eA.render();
  ok(
    !!edoc.querySelector('.fr-kahf [data-a="fr-ev"][data-k="kahf"]') && !edoc.querySelector('.fr-list [data-k="kahf"]'),
    'Jumuʿah shows al-Kahf once (with evidence button) instead of duplicating it in the Sunnahs list'
  );

  /* Shared motion gating: respects prefs.motion, prefs.calm, and prefers-reduced-motion */
  eA.S.prefs.motion = true;
  eA.S.prefs.calm = false;
  ok(eA.motionOn() === true, 'A.motionOn() is true when motion is on and calm is off');
  eA.S.prefs.calm = true;
  ok(eA.motionOn() === false, 'A.motionOn() is false in Large & calm mode');
  eA.S.prefs.calm = false;
  eA.S.prefs.motion = false;
  ok(eA.motionOn() === false, 'A.motionOn() is false when motion is off');
  eA.S.prefs.motion = true;

  /* Number rolling helper updates text cleanly and adds directional class only when motion is on */
  const rollEl = edoc.createElement('b');
  rollEl.className = 'num';
  eA.rollNum(rollEl, '26', 1);
  ok(rollEl.textContent === '26' && rollEl.classList.contains('num-roll-up'), 'A.rollNum rolls up on increment');
  eA.rollNum(rollEl, '24', -1);
  ok(rollEl.textContent === '24' && rollEl.classList.contains('num-roll-dn'), 'A.rollNum rolls down on decrement');
  eA.S.prefs.motion = false;
  rollEl.className = 'num';
  eA.rollNum(rollEl, '22', -1);
  ok(
    rollEl.textContent === '22' && !rollEl.classList.contains('num-roll-dn'),
    'A.rollNum skips animation when motion is off'
  );
  eA.S.prefs.motion = true;

  /* Checkmark does not flash on initial render (only gets .just-on after an explicit user toggle) */
  ew.location.hash = '#/salah';
  eA.render();
  ok(!edoc.querySelector('.just-on'), 'rendered view never starts with .just-on flash');

  enEnv.w.close();
}

/* Qurʾān plumbing: sanitiser guard, passages, tarāwīḥ (29 & 30 nights), juzʾ/ḥizb rings, khatm lifecycle,
   device merge, backup/restore round trip, reading reminders, search, post-ṣalāh link, insights, page drop & wipe. */
{
  /* 1. Sanitiser withstands malformed input without dropping good records */
  const env = boot('2026-11-02T09:00:00Z', settled),
    A = env.w.A,
    K = A.quran,
    today = A.today(),
    yest = A.shift(today, -1);
  const raw = JSON.parse(A.exportJSON());
  const hugeDays = Array.from({ length: 4000 }, (_, i) => (i % 3 === 0 ? 999 : i % 3 === 1 ? -1 : 'bad'));
  hugeDays.push(1, 42, '604', 42, 0, 605, 1.5);
  const hugePast = Array.from({ length: 600 }, (_, i) => ({
    start: '2024-01-01',
    end: '2024-01-30',
    extra: 'drop' + i
  }));
  hugePast.push({ start: '2026-03-01', end: '2026-03-29', evil: 1 }, { start: '2026-04-10', end: '2026-04-01' }, null);
  const hugeMarks = Array.from({ length: 300 }, (_, i) => ({ s: 2, a: (i % 280) + 1, t: 1700000000000 + i, junk: 1 }));
  hugeMarks.unshift({ s: 1, a: 99, t: 10 }, { s: 115, a: 1, t: 10 }, { s: 2, a: 255, t: 1700000999999, extra: true });
  raw.state.quran = {
    unknownTopKey: 'drop-me',
    at: { p: 605, t: -99, extra: 1 },
    days: {
      [today]: hugeDays,
      [yest]: 12,
      '2026-02-30': [1, 2],
      'not-a-date': [3],
      '2026-10-01': [0, 605, 'x'],
      '2026-10-02': 0,
      '2026-10-03': 700
    },
    khatm: {
      on: true,
      start: yest,
      end: A.shift(today, 28),
      from: 999,
      by: 'bogus',
      read: { 1: yest, 2: today, 0: today, 605: today, foo: today, 3: '2026-02-30' },
      past: hugePast,
      unknown: 1
    },
    hifz: {
      604: [3, yest, 14, 'extra1', 'extra2', 'extra3'],
      603: [2, today, 999],
      602: [4, today, 1],
      605: [3, today, 14],
      bad: [3, today, 14]
    },
    marks: hugeMarks,
    led: { 112: yest, r1: today, 0: today, 115: today, r241: today, 2: '2026-02-30', bad: today },
    lead: {
      len: 'huge',
      plan: {
        'fajr:usual': ['2', 'bad', 999, 'r3', ...Array.from({ length: 40 }, () => 112)],
        'unknown:key': [112],
        'isha:short': ['bad', 0]
      }
    },
    tw: { way: 'alien', rak: 99, part: 9, end: 50, to: { [yest]: '12', [today]: 241, '2026-02-30': 5, bad: 1 } },
    rem: { khatm: 'fajr', tw: 'midnight', hifz: 123, extra: 'fajr' },
    home: 'nowhere',
    night: 'purple',
    till: 'forever',
    set: -5,
    hint: 'yes'
  };
  A.importJSON(JSON.stringify(raw), 'replace');
  const q = A.S.quran;
  ok(!('unknownTopKey' in q), 'sanitiser drops unknown top-level quran keys');
  ok(q.at.p === 0 && q.at.t === 0, 'sanitiser resets out-of-range page and negative timestamp in at');
  ok(
    Array.isArray(q.days[today]) &&
      q.days[today].length === 3 &&
      q.days[today].includes(1) &&
      q.days[today].includes(42) &&
      q.days[today].includes(604) &&
      q.days[yest] === 12 &&
      !q.days['2026-02-30'] &&
      !q.days['2026-10-01'] &&
      !q.days['2026-10-02'] &&
      !q.days['2026-10-03'],
    'sanitiser preserves valid pages/counts in days and removes invalid/empty entries'
  );
  ok(
    q.khatm.on &&
      q.khatm.from === 1 &&
      q.khatm.by === 'prayer' &&
      Object.keys(q.khatm.read).length === 2 &&
      q.khatm.read[1] === yest &&
      q.khatm.read[2] === today &&
      q.khatm.past.length === 500 &&
      q.khatm.past[499].end === '2026-03-29' &&
      !('evil' in q.khatm.past[499]),
    'sanitiser cleans khatm fields, strips unknown keys and caps huge past arrays without losing latest'
  );
  ok(
    q.hifz[604].length === 3 &&
      q.hifz[604][0] === 3 &&
      q.hifz[603][2] === 1 &&
      !q.hifz[602] &&
      !q.hifz[605] &&
      !q.hifz.bad,
    'sanitiser normalises hifz tuples and keeps valid pages'
  );
  ok(
    q.marks.length === 200 &&
      q.marks[0].s === 2 &&
      q.marks[0].a === 255 &&
      !('extra' in q.marks[0]) &&
      !q.marks.some((m) => m.s === 1 && m.a === 99),
    'sanitiser enforces per-sūrah verse bounds, strips unknown keys and caps marks at 200'
  );
  ok(
    q.led[112] === yest &&
      q.led.r1 === today &&
      !q.led[0] &&
      !q.led[115] &&
      !q.led.r241 &&
      !q.led[2] &&
      q.lead.len === 'usual' &&
      q.lead.plan['fajr:usual'].length === 20 &&
      q.lead.plan['fajr:usual'][0] === 2 &&
      q.lead.plan['fajr:usual'][1] === 'r3' &&
      !q.lead.plan['unknown:key'] &&
      !q.lead.plan['isha:short'],
    'sanitiser cleans led and lead.plan without dropping good passages'
  );
  ok(
    q.tw.way === '' &&
      q.tw.rak === 8 &&
      q.tw.part === 0 &&
      q.tw.end === 0 &&
      q.tw.to[yest] === 12 &&
      !q.tw.to[today] &&
      q.rem.khatm === 'fajr' &&
      q.rem.tw === '' &&
      q.rem.hifz === '' &&
      q.home === '' &&
      q.night === '' &&
      q.till === 'on',
    'sanitiser guards tarāwīḥ, reminders and display enums'
  );

  /* 2. Passages for prayer: levels, suggest, muṣḥaf order, avoid, led, isPassage */
  A.reset();
  A.S.profile.onboarded = true;
  A.S.loc = settled.loc;
  K.setLevel(604, 604, 3, 's112');
  ok(
    K.passageKnown(K.passage(112)) === 2 && !K.passageKnown(K.passage(113)) && !K.passageKnown(K.passage(114)),
    'one shared-page surah does not certify its neighbours'
  );
  ok(K.level(604) === 0 && K.levelOf(604, 604, 's112').part === 1, 'partial page stays partial');
  K.setLevel(604, 604, 0, 'v112:2');
  ok(
    !K.passageKnown(K.passage(112)) && K.levelOf(604, 604, 's112').part < 1,
    'one excluded verse disqualifies the whole passage'
  );
  K.setLevel(604, 604, 3, 's114');
  const partialRecord = A.exportJSON();
  A.reset();
  A.importJSON(partialRecord);
  ok(K.passageKnown(K.passage(114)) && !K.passageKnown(K.passage(112)), 'verse exceptions survive restore');
  /* a mark changed by mistake goes back exactly as it was, and is newer than the mistake on another device */
  const before = JSON.stringify(
    [604].map((p) => [K.levelOf(p, p, 's112'), K.levelOf(p, p, 's113'), K.levelOf(p, p, 's114')])
  );
  const mistake = K.setLevel(604, 604, 0);
  const wrong = A.S.quran.pageStamp[604];
  ok(!K.levelOf(604, 604).level, 'the page was cleared');
  K.restore(mistake);
  ok(
    JSON.stringify([604].map((p) => [K.levelOf(p, p, 's112'), K.levelOf(p, p, 's113'), K.levelOf(p, p, 's114')])) ===
      before && A.S.quran.pageStamp[604] > wrong,
    'undo gives back every verse as it was'
  );
  /* the review begun: a share a day, the weak first, and everything round in the days that were promised */
  {
    const kept = JSON.stringify(A.S.quran);
    K.setLevel(1, 604, 0);
    K.setLevel(582, 601, 3);
    K.setLevel(440, 445, 2);
    K.beginReview(5);
    const count = (l) => l.reduce((n, r) => n + r.to - r.from + 1, 0);
    let due = K.due();
    ok(count(due) === 5 && due[0].from === 440 && due[0].first, 'the first share is due at once, the weak pages first');
    K.reviewed(440, 444, [442]);
    ok(
      A.S.quran.hifz[442][2] === 1 && A.S.quran.hifz[441][2] === 3 && K.todayDone().length === 5,
      'only the page that slipped comes back tomorrow'
    );
    ok(!K.due().length, 'nothing more is asked for once the share is done');
    A.S.quran.rem.hifz = 'asr';
    ok(
      !K.ring(A.today(), A.pday(A.today())).some((r) => /^qhifz/.test(r.id)),
      'no reminder rings for a share already done'
    );
    const seen = new Set([440, 441, 442, 443, 444]);
    const back = (n) => {
      for (const p of Object.keys(A.S.quran.hifz)) A.S.quran.hifz[p][1] = A.shift(A.S.quran.hifz[p][1], -n);
      A.S.quran.rv.day = A.shift(A.S.quran.rv.day, -n);
    };
    for (let i = 1; i < 6; i++) {
      back(1);
      for (const r of K.due()) {
        for (let p = r.from; p <= r.to; p++) seen.add(p);
        K.reviewed(r.from, r.to, true);
      }
    }
    ok(seen.size === 26, 'twenty-six pages at five a day are all gone over in six days, not ' + seen.size);
    A.S.quran = JSON.parse(kept);
  }
  /* memorising: the lessons, their steps, the days they are made firm in, and two devices */
  {
    const kept = JSON.stringify(A.S.quran),
      z = () => A.S.quran.hz,
      back = () => {
        const d = (k) => k && A.shift(k, -1);
        z().last = d(z().last);
        for (const r of z().rec) Object.assign(r, { l: d(r.l), x: d(r.x) });
        for (const x of Object.values(A.S.quran.hifz).concat(Object.values(A.S.quran.verses))) x[1] = d(x[1]);
      };
    K.setLevel(1, 604, 0);
    for (const way of ['up', 'down', 's2', 's114', 'j1', 'j30'])
      for (const size of [3, 5, 8, 15]) {
        const seen = {};
        let n = 0,
          over = 0;
        for (const l of K.lessons(way, size))
          for (const [s, a, b] of l.set)
            for (let v = a; v <= b; v++) {
              if (seen[s + ':' + v]) over++;
              seen[s + ':' + v] = 1;
              n++;
            }
        const all = { up: 6236, down: 6236, s2: 286, s114: 6, j1: 148, j30: 564 }[way];
        ok(n === all && !over, 'lessons ' + way + ' ' + size + ': every verse once, ' + n + ' of ' + all);
        ok(
          K.lessons(way, size).every((l) => l.lines <= size * 1.55 || l.set[0][1] === l.set[0][2]),
          'lessons ' + way + ' ' + size + ': none is far longer than was asked for'
        );
      }
    ok(
      String(K.lessons('up', 5, 2).map((l) => l.set.join())) === '1,1,7,114,1,6' &&
        String(K.lessons('down', 5, 2)[1].set[0].slice(0, 2)) === '2,1',
      'al-Fātiḥah is first, whole, whichever way is taken'
    );
    const steps = K.lessonSteps({ set: [[78, 1, 6]], n: 10 });
    ok(
      steps.map((x) => x.k).join() === 'look,mem,look,mem,join,look,mem,join,look,mem,all,look,mem,join,look,mem,all' &&
        steps[0].n === 10 &&
        steps[1].n === 5 &&
        steps[16].on.length === 6,
      'each verse is looked at, said from memory and joined, and all of them together at the fourth and the last'
    );
    K.planLessons({ way: 's78', size: 5, reps: 10, rest: [] });
    const first = K.openLesson();
    first.i = 3;
    ok(K.hzNext().kind === 'fresh' && K.openLesson().i === 3, 'a lesson left midway goes on from there');
    K.learnt(first.set);
    const [s, a, b] = first.set[0];
    ok(
      K.verseLevel(s, a) === 1 && K.verseLevel(s, b + 1) === 0 && !K.hzNext(),
      'learnt, and nothing more is asked today'
    );
    ok(K.openLesson().set[0][1] === b + 1, 'the next lesson begins where the last one ended');
    back();
    ok(K.hzNext().kind === 'recent', 'the next day begins with what was learnt the day before');
    K.recited(K.recentDue()[0].list, K.recents());
    ok(K.hzNext().kind === 'slip', 'what slipped is gone over before anything new');
    K.learnt(z().redo.set, true);
    ok(K.hzNext().kind === 'fresh' && z().rec[0].n === 0, 'and then the new lesson follows');
    for (let i = 0; i < 7; i++) {
      back();
      K.recited(K.recentDue()[0].list, []);
    }
    ok(
      !K.recents().length && K.verseLevel(s, a) === 2 && !K.due().length,
      'after seven good days it is firm, and joins the review'
    );
    back();
    ok(K.due().length === 1 && K.due()[0].from === K.pageOf(s, a), 'the review asks for it from the next day');
    K.reviewed(K.pageOf(s, a), K.pageOf(s, a), true);
    const gap = A.S.quran.verses[s + ':' + a][2];
    K.reviewed(K.pageOf(s, a), K.pageOf(s, a), true);
    ok(A.S.quran.verses[s + ':' + a][2] === gap, 'gone over twice in one day it counts once');
    const week = new Date(A.today() + 'T12:00:00').getDay();
    K.planLessons({ way: 's78', size: 5, reps: 10, rest: [week] });
    z().last = '';
    ok(!K.hzDay().fresh && K.hzDay().rest, 'a day of rest asks for no new lesson');
    K.planLessons({ way: 's78', size: 15, reps: 20, rest: [] });
    ok(K.openLesson().n === 20, 'a lesson not yet begun follows the new plan');
    /* kept and brought back, and joined with another device's */
    K.learnt(K.openLesson().set);
    const mine = A.exportJSON(),
      n = z().rec.length;
    A.reset();
    A.importJSON(mine);
    ok(
      z().on && z().size === 15 && z().rec.length === n && K.recents().length === n,
      'the plan and its lessons survive a backup'
    );
    A.importJSON(mine);
    ok(z().rec.length === n, 'the same backup twice adds no lesson');
    z().now = { set: [[78, 1, 400]], i: 0, c: 0, n: 10, t: 1 };
    z().way = 's999';
    z().rest = [0, 1, 2, 3, 4, 5, 6];
    const odd = A.exportJSON();
    A.reset();
    A.importJSON(odd);
    ok(!z().now && z().way !== 's999' && z().rest.length < 7, 'a damaged plan is put right');
    /* how it is going: the plan's days and sums, lived through day by day */
    const near = (x, y) => Math.abs(x - y) < 0.05,
      night = () => {
        back();
        const d = (k) => k && A.shift(k, -1);
        /* the clock stands still and the days are moved instead, so the days of rest move with them */
        Object.assign(z(), { from: d(z().from), goal: d(z().goal), rest: z().rest.map((x) => (x + 6) % 7) });
        for (const k of ['done', 'said'])
          z()[k] = Object.fromEntries(Object.entries(z()[k]).map(([x, v]) => [d(x), v]));
      },
      begin = (x) => {
        K.setLevel(1, 604, 0);
        Object.assign(z(), { rec: [], now: null, redo: null, last: '', done: {}, said: {}, goal: '' });
        K.planLessons(Object.assign({ way: 'up', size: 5, reps: 10, rest: [], yrs: 0 }, x));
      };
    for (const rest of [[], [5], [0, 1, 2, 3, 4, 5]])
      for (const n of [1, 2, 3, 5, 10]) {
        const x = { way: 'up', rest },
          by = K.yearsOn(n),
          size = K.sizeFor(x, by),
          end = (s) => K.lessonsEnd({ way: 'up', rest, size: s }).end;
        if (size < 40)
          ok(
            end(size) <= by && (size <= 1.5 || end(size - 0.5) > by),
            n + ' years: ' + size + ' lines is the least that does it'
          );
      }
    for (const rest of [[], [5], [1, 3, 5, 6]]) {
      begin({ way: 'j30', size: 8, rest });
      const goal0 = K.hzGoing(),
        n0 = goal0.list.length;
      ok(!goal0.ahead && goal0.part === 0 && goal0.end === z().goal, 'a plan begins on time, with nothing done');
      ok(
        near(
          goal0.years.reduce((t, y) => t + y.plan, 0),
          z().sum
        ),
        'the years together ask for the whole plan'
      );
      let days = 0,
        odd = '',
        taught = 0;
      while (K.hzGoing().end && days < 400) {
        if (K.hzDay().fresh) {
          const g = K.hzGoing(),
            due = g.next.filter((x) => x.n === 1);
          if (g.ahead) odd += ' day ' + days + ': ' + g.ahead;
          K.learnt(K.openLesson().set);
          taught++;
          for (const x of due)
            if (x.kind === 's' && K.verseLevel(x.id, 1) < 1) odd += ' sūrah ' + x.id + ' was not complete';
          const a = K.hzGoing();
          if (!near(a.left + K.hzLog(a.from, A.today()).learnt, z().sum)) odd += ' sum on day ' + days;
          if (a.ahead) odd += ' after day ' + days + ': ' + a.ahead;
          if (!a.end) break;
        }
        night();
        days++;
      }
      ok(!odd, 'kept to every day, it is on time every day' + odd);
      ok(taught === n0 && z().goal === A.today(), 'and ends on the day that was set, after ' + n0 + ' lessons');
      const g = K.hzGoing();
      ok(
        g.part === 1 &&
          !g.next.length &&
          near(
            g.years.reduce((t, y) => t + y.got, 0),
            z().sum
          ),
        'all of it learnt'
      );
    }
    begin({ way: 'up', size: 5 });
    for (let i = 0; i < 20; i++) {
      if (i % 4) K.learnt(K.openLesson().set);
      night();
    }
    let g = K.hzGoing();
    ok(g.ahead === -5, 'five days missed are five days behind, not ' + g.ahead);
    ok(g.pace > g.end, 'the recent pace ends later than the plan when days are missed');
    const need = K.sizeFor(z(), z().goal);
    ok(
      need > 5 && K.lessonsEnd({ way: 'up', rest: [], size: need }).end <= z().goal,
      'a little more a day reaches the date'
    );
    for (let i = 0; i < 7; i++) K.learnt(K.openLesson().set);
    ok(K.hzGoing().ahead >= 1, 'more lessons in a day bring the end nearer');
    const total = K.hzLog('2000-01-01', A.today()).learnt;
    z().done[A.shift(A.today(), -400)] = ['1:1-7'];
    ok(near(K.hzLog('2000-01-01', A.today()).learnt, total), 'a verse learnt twice is counted once');
    const copy = JSON.stringify(z());
    A.importJSON(A.exportJSON());
    ok(
      JSON.stringify(z().done) === JSON.stringify(JSON.parse(copy).done) && z().goal === JSON.parse(copy).goal,
      'the history and the date survive a backup, and are not doubled'
    );
    z().done = { bad: ['1:1-7'], '2026-01-01': ['1:1-9', 'x', '1:1-7', '1:1-7'] };
    z().said = { '2026-01-01': -4, '2026-01-02': 7 };
    z().size = 5.3;
    const worse = A.exportJSON();
    A.reset();
    A.importJSON(worse);
    ok(
      String(Object.entries(z().done)) === '2026-01-01,1:1-7' &&
        String(Object.entries(z().said)) === '2026-01-02,7' &&
        z().size === 5,
      'a damaged history is put right'
    );
    const whole = A.exportJSON();
    /* two devices: a lesson only looked at never puts aside one under way, whichever is joined to the other */
    {
      const set = [[78, 1, 5]],
        state = (now) => {
          A.reset();
          K.planLessons({ way: 's78', size: 5, reps: 10, rest: [], yrs: 0 });
          if (now) z().now = now;
          else K.openLesson();
          A.save();
          return A.exportJSON();
        },
        begun = state({ set, i: 7, c: 3, n: 10, t: 1000 }),
        looked = state(null);
      for (const [a, b] of [
        [begun, looked],
        [looked, begun]
      ]) {
        A.reset();
        A.importJSON(a);
        A.mergeSync(b);
        ok(z().now && z().now.i === 7 && z().now.c === 3, 'a lesson under way is kept when devices are joined');
      }
    }
    /* changing how often a verse is repeated, or the days, never moves a date that was set by years */
    {
      A.reset();
      const week = A.dow(A.today());
      z().yrs = 3;
      K.planLessons({ way: 'up', size: K.sizeFor({ way: 'up', rest: [] }, K.yearsOn(3)), reps: 10, rest: [], yrs: 3 });
      z().goal = A.shift(z().goal, -365);
      z().from = A.shift(A.today(), -365);
      const goal = z().goal,
        from = z().from;
      K.planLessons({ way: 'up', size: z().size, reps: 20, rest: [], yrs: 3 }, goal);
      ok(z().goal === goal && z().from === from && z().reps === 20, 'more repeats leave the finish date alone');
      const size = K.sizeFor({ way: 'up', rest: [week] }, goal);
      K.planLessons({ way: 'up', size, reps: 20, rest: [week], yrs: 3 }, goal);
      ok(z().goal === goal && K.hzGoing().end <= goal, 'a day off keeps the date, and the share still reaches it');
      /* paused, the date waits with it */
      const ahead = K.hzGoing().ahead;
      Object.assign(z(), { on: false, off: A.shift(A.today(), -60) });
      z().goal = A.shift(goal, -60);
      ok(K.hzGoing().goal === goal && K.hzGoing().ahead === ahead, 'sixty days of pause put nobody behind');
      K.planLessons({ way: 'up', size, reps: 20, rest: [week], yrs: 3 }, K.hzGoal());
      ok(z().on && !z().off && z().goal === goal, 'going on moves the date by the days it waited');
      /* a clock that was wrong */
      z().last = A.shift(A.today(), 400);
      z().rest = [];
      ok(K.hzDay().fresh, 'a last lesson in days to come does not stop the next');
      z().rec = [{ s: 114, a: 1, b: 6, n: 1, l: A.shift(A.today(), 400), x: '' }];
      K.setLevel(604, 604, 1, 's114');
      ok(K.recentDue().length === 1, 'nor does it put off what was learnt lately');
      const got = K.hzLog('2000-01-01', A.today()).learnt;
      z().done[A.today()] = ['113:1-5'];
      ok(near(K.hzLog('2000-01-01', A.today()).learnt, got), 'what is marked as not known is not counted as learnt');
      /* without years: other days of the week move the last day, and what was done ahead stays ahead */
      A.reset();
      K.planLessons({ way: 's2', size: 5, reps: 10, rest: [], yrs: 0 });
      const before = A.shift(A.today(), -40);
      Object.assign(z(), { from: before, goal: A.shift(z().goal, 45) });
      const was = K.hzGoing();
      K.planLessons({ way: 's2', size: 5, reps: 10, rest: [week], yrs: 0 });
      ok(
        K.hzGoing().ahead === was.ahead && z().from === before && K.hzGoing().end > was.end,
        'a day off moves the last day and keeps what was gained'
      );
      /* several sūrahs wiped at once come back as they were, a page they share too */
      A.reset();
      K.setLevel(600, 604, 3);
      K.setLevel(K.sura(112).p, K.sura(112).p, 1, 's112');
      const levels = () =>
        JSON.stringify(
          [...Array(5)].map((_, i) => [112, 113, 114].map((s) => K.levelOf(600 + i, 600 + i, 's' + s).level))
        );
      const marks = levels();
      let had = [];
      for (let s = 105; s <= 114; s++) had = K.setLevel(K.sura(s).p, K.suraEnd(s), 0, 's' + s).concat(had);
      ok(levels() !== marks && !K.level(604), 'the sūrahs are wiped');
      K.restore(had);
      ok(levels() === marks && K.level(602) === 3, 'and undone, every page is as it was');
      A.reset();
      A.importJSON(whole);
    }
    A.S.quran = JSON.parse(kept);
  }
  K.setLevel(604, 604, 1); /* learning: excluded */
  ok(K.canLead().length === 0, 'pages still being learnt are never offered for prayer');
  K.setLevel(602, 604, 3); /* strong: short sūrahs 106..114 */
  K.setLevel(601, 601, 2); /* to review: 103..105 */
  const can = K.canLead();
  ok(
    can.some((x) => x.id === 112 && !x.due) && can.some((x) => x.id === 103 && x.due),
    'canLead marks review pages as due and strong pages as ready'
  );
  const pick1 = K.suggest(2, 'short');
  ok(pick1.length === 2 && pick1[0] < pick1[1], 'suggest returns two passages in muṣḥaf order');
  const pickAvoid = K.suggest(2, 'short', pick1);
  ok(
    pickAvoid.every((id) => !pick1.includes(id)),
    'suggest respects avoid list'
  );
  K.led(pick1, today);
  const pickAfter = K.suggest(2, 'short');
  ok(
    pickAfter.every((id) => !pick1.includes(id)) && A.S.quran.led[pick1[0]] === today,
    'led records today and moves those passages to the back of the queue'
  );
  /* Long sūrah quarter passage */
  K.setLevel(1, 25, 3);
  ok(
    K.canLead().some((x) => x.id === 'r2') &&
      K.isPassage(112) &&
      K.isPassage('r240') &&
      !K.isPassage(0) &&
      !K.isPassage(115) &&
      !K.isPassage('r0') &&
      !K.isPassage('r241') &&
      !K.isPassage('bad'),
    'long sūrah quarters enter canLead and isPassage validates bounds'
  );

  /* 3. Juzʾ and ḥizb boundaries, progress and dial rings */
  let boundsOk = K.juz(1).p === 1 && K.juz(30).end === 604 && K.hizb(1).p === 1 && K.hizb(60).end === 604;
  for (let j = 1; j <= 30; j++) {
    const x = K.juz(j);
    if (!(x.p >= 1 && x.p <= x.end && x.end <= 604)) boundsOk = false;
  }
  for (let h = 1; h <= 60; h++) {
    const x = K.hizb(h);
    if (!(x.p >= 1 && x.p <= x.end && x.end <= 604)) boundsOk = false;
  }
  for (let p = 1; p <= 604; p++) {
    const j = K.juzOf(p),
      h = K.hizbOf(p);
    if (!(j >= 1 && j <= 30 && h >= 1 && h <= 60)) boundsOk = false;
  }
  ok(boundsOk, 'all 30 juzʾ, 60 ḥizb and 604 pages have valid boundaries');
  ok(
    /stroke-dasharray:0\.930 2/.test(K.dial(0.99)) && /stroke-dasharray:1\.000 2/.test(K.dial(1)),
    'dial ring stays open short of completion and closes at 1'
  );

  /* 4. Khatm start, shares, progress, undo, finish and stop */
  K.begin(30, 1, 'prayer');
  const kh0 = K.khatm(),
    shares = K.shares();
  ok(
    kh0.on &&
      kh0.left === 604 &&
      kh0.share === Math.ceil(604 / 30) &&
      kh0.togo === kh0.share &&
      shares.length === 5 &&
      shares.reduce((s, x) => s + x.n, 0) === kh0.share,
    'khatm start computes daily share split evenly across the five prayers'
  );
  const beforeJuz = K.log(1, 1, 'read');
  K.juzRead(1, true);
  K.log(2, 2, 'read');
  K.juzRead(1, false);
  ok(
    K.readToday(1) && K.readToday(2) && !K.readToday(3) && K.khatm().read === 2,
    'unticking a juz preserves previous and subsequent manual reading'
  );
  K.undo(beforeJuz);
  ok(K.readToday(2) && !K.readToday(1), 'undo preserves a newer independent reading');
  A.S.quran.days[today] = [];
  A.S.quran.khatm.read = {};
  const shared = Array.from({ length: 29 }, (_, i) => i + 1).find((j) => K.juz(j).end === K.juz(j + 1).p);
  const boundary = K.juz(shared).end;
  const z = A.S.ramadan.khatm.juz;
  z[shared] = Date.now();
  K.juzRead(shared, true);
  ok(!K.readToday(boundary), 'one side of a split juz does not credit a full page');
  z[shared + 1] = Date.now();
  K.juzRead(shared + 1, true);
  ok(K.readToday(boundary), 'the second segment completes the page');
  delete z[shared];
  delete z[shared + 1];
  K.juzRead(shared, false);
  K.juzRead(shared + 1, false);
  const had1 = K.log(1, 5, 'read');
  ok(
    K.khatm().read === 5 && K.khatm().next === 6 && K.juzDone(1) > 0 && K.juzDone(1) < 1,
    'khatm log advances read, next and juzDone'
  );
  K.undo(had1);
  ok(K.khatm().read === 0 && K.khatm().next === 1 && K.juzDone(1) === 0, 'khatm undo restores read, next and juzDone');
  K.log(1, 604, 'read');
  ok(K.khatm().done && K.juzDone(30) === 1, 'logging all 604 pages marks khatm and juzʾ 30 complete');
  K.finish();
  ok(!K.khatm().on && K.khatm().past === 1 && A.S.quran.khatm.past.length === 1, 'khatm finish archives completion');
  K.begin(15, 1, 'day');
  K.log(1, 3, 'read');
  const activeSnapshot = A.exportJSON();
  K.stop();
  A.mergeSync(activeSnapshot);
  ok(!K.khatm().on, 'merging an old snapshot cannot reopen a stopped plan');
  K.save(2, 255);
  const withBookmark = A.exportJSON();
  K.save(2, 255);
  A.mergeSync(withBookmark);
  ok(!K.saved(2, 255), 'deleted bookmark stays deleted on repeat merge');
  ok(!K.khatm().on && K.on(today) >= 3, 'khatm stop ends plan while keeping daily reading record');

  /* 5. Backup then restore round trip carries every Qurʾān record */
  K.begin(30, 10, 'prayer');
  K.log(10, 14, 'read');
  K.at(14);
  K.save(2, 255);
  K.setLevel(604, 604, 3);
  const prior604 = K.readToday(604);
  K.led([112], today);
  ok(K.readToday(604) === prior604, 'a short surah cannot credit its neighbours');
  A.S.quran.lead.len = 'long';
  A.S.quran.lead.plan['maghrib:long'] = [112, 114];
  A.S.quran.tw = { way: 'lead', rak: 20, part: 1, end: 27, to: { [yest]: 16 } };
  A.S.quran.rem = { khatm: 'fajr', tw: 'dhuhr', twRam: true, hifz: 'asr', stay: true };
  A.S.quran.home = 'khatm';
  A.S.quran.night = 'on';
  A.S.quran.till = 'sura';
  const snap = JSON.parse(JSON.stringify(A.S.quran));
  const exported = A.exportJSON();
  A.reset();
  ok(!K.everRead() && !K.khatm().on && !A.S.quran.marks.length, 'reset clears every Qurʾān record');
  A.importJSON(exported, 'replace');
  ok(
    JSON.stringify(A.S.quran) === JSON.stringify(snap),
    'backup then restore round trip preserves every S.quran field'
  );

  /* 6. Merge of two devices' Qurʾān records (Wi-Fi sync / merge import) */
  const devA = JSON.parse(A.exportJSON());
  devA.state.quran = {
    at: { p: 10, t: 1000 },
    days: { [today]: [1, 2], [yest]: [5] },
    khatm: {
      on: true,
      start: yest,
      end: A.shift(today, 28),
      from: 1,
      by: 'prayer',
      read: { 1: yest, 2: today },
      past: [{ start: '2025-01-01', end: '2025-01-30' }]
    },
    hifz: { 604: [2, yest, 1] },
    marks: [{ s: 2, a: 255, t: 100 }],
    led: { 112: yest },
    lead: { len: 'usual', plan: {} },
    tw: { way: '', rak: 8, part: 0, end: 0, to: { [yest]: 8 } },
    rem: { khatm: 'fajr', tw: '', hifz: '' },
    home: '',
    night: '',
    till: 'on',
    set: 0,
    hint: 0
  };
  const devB = JSON.parse(A.exportJSON());
  devB.state.quran = {
    at: { p: 25, t: 2000 },
    days: { [today]: [2, 3, 4], [A.shift(today, -2)]: [9] },
    khatm: {
      on: true,
      start: yest,
      end: A.shift(today, 28),
      from: 1,
      by: 'prayer',
      read: { 2: today, 3: today, 4: today },
      past: [{ start: '2026-01-01', end: '2026-01-30' }]
    },
    hifz: { 604: [3, today, 14], 603: [3, today, 14] },
    marks: [
      { s: 2, a: 255, t: 100 },
      { s: 18, a: 10, t: 200 }
    ],
    led: { 112: today, 114: yest },
    lead: { len: 'long', plan: { 'isha:long': [112, 114] } },
    tw: { way: 'lead', rak: 20, part: 2, end: 27, to: { [yest]: 16, [today]: 24 } },
    rem: { khatm: '', tw: 'dhuhr', hifz: 'maghrib' },
    home: 'khatm',
    night: 'on',
    till: 'sura',
    set: 0,
    hint: 0
  };
  A.importJSON(JSON.stringify(devA), 'replace');
  A.mergeSync(JSON.stringify(devB));
  A.mergeSync(JSON.stringify(devB)); /* idempotent */
  const mq = A.S.quran;
  ok(
    mq.at.p === 25 &&
      mq.days[today].length === 4 &&
      mq.days[yest].length === 1 &&
      mq.days[A.shift(today, -2)].length === 1 &&
      Object.keys(mq.khatm.read).length === 4 &&
      mq.khatm.past.length === 2 &&
      mq.hifz[604][0] === 3 &&
      mq.hifz[603][0] === 3 &&
      mq.marks.length === 2 &&
      mq.led[112] === today &&
      mq.led[114] === yest &&
      mq.lead.len === 'long' &&
      mq.lead.plan['isha:long'].length === 2 &&
      mq.tw.way === 'lead' &&
      mq.tw.rak === 20 &&
      mq.tw.part === 2 &&
      mq.tw.end === 27 &&
      mq.tw.to[yest] === 16 &&
      mq.tw.to[today] === 24 &&
      mq.rem.khatm === 'fajr' &&
      mq.rem.tw === 'dhuhr' &&
      mq.rem.hifz === 'maghrib' &&
      mq.home === 'khatm' &&
      mq.night === 'on',
    'two devices’ Qurʾān records merge completely and idempotently across Wi-Fi sync'
  );

  /* 7. Search finds Qurʾān home, sūrahs (EN, AR, number), juz, page, 2:255, khatm, memorising, passages, tarāwīḥ, progress */
  const topHref = (qs) => {
    const r = A.searchAll(qs).list;
    return r.length ? r[0].d.href : '';
  };
  ok(topHref('quran') === '#/quran', 'search finds Qurʾān home');
  ok(topHref('Al-Baqarah') === '#/q/2' && topHref('baqarah') === '#/q/2', 'search finds sūrah by English name');
  ok(topHref('الكهف') === '#/q/293' && topHref('الفاتحة') === '#/q/1', 'search finds sūrah by Arabic name');
  ok(
    topHref('18') === '#/q/293' && topHref('surah 36') === '#/q/440' && topHref('سورة ١١٢') === '#/q/604',
    'search finds sūrah by number'
  );
  ok(topHref('juz 30') === '#/q/582' && topHref('جزء ١') === '#/q/1', 'search finds juz N');
  ok(topHref('page 42') === '#/q/42' && topHref('صفحة ٦٠٤') === '#/q/604', 'search finds page N');
  ok(topHref('2:255') === '#/q/42' && topHref('٢:٢٥٥') === '#/q/42', 'search finds 2:255 verse references');
  ok(
    A.searchAll('khatm').list.some((x) => x.d.href === '#/quran/khatm'),
    'search finds khatm'
  );
  ok(
    A.searchAll('memorising').list.some((x) => x.d.href === '#/quran/known'),
    'search finds memorising'
  );
  ok(
    A.searchAll('passages for prayer').list.some((x) => x.d.href === '#/quran/lead'),
    'search finds passages for prayer'
  );
  ok(
    A.searchAll('tarawih').list.some((x) => x.d.href === '#/quran/tarawih'),
    'search finds tarāwīḥ'
  );
  ok(
    A.searchAll('reading progress').list.some((x) => x.d.href === '#/quran/progress'),
    'search finds reading progress'
  );

  /* 8. Insights includes Qurʾān reading when there is a record, and omits it when none */
  visit(env, '#/insights');
  ok(!!env.w.document.querySelector('#chQuran'), 'Insights shows Qurʾān reading chart when a record exists');
  A.S.quran.days = {};
  visit(env, '#/insights');
  ok(!env.w.document.querySelector('#chQuran'), 'Insights omits Qurʾān reading chart when no record exists');

  /* 9. Post-ṣalāh finish offers quiet "Read your pages" only when khatm has pages left today */
  K.begin(30, 1, 'prayer');
  const sItems = A.items('salah', 'fajr'),
    sCk = A.colKey('salah', 'fajr');
  sItems.slice(0, -1).forEach((it) => {
    if (it.kind !== 'open') A.setCnt(today, sCk, it.id, it.target);
  });
  const lastSalah = sItems[sItems.length - 1];
  visit(env, '#/r/salah/' + (sItems.length - 1) + '/fajr');
  A.setCnt(today, sCk, lastSalah.id, lastSalah.target - 1);
  /* Complete the last item via reader confirm button */
  env.w.A.acts['rd-flag'] ? null : null;
  A.setCnt(today, sCk, lastSalah.id, 0);
  visit(env, '#/r/salah/' + (sItems.length - 1) + '/fajr');
  /* Trigger completion directly by navigating to finish via pace/flag */
  const lastIt = sItems[sItems.length - 1];
  if (lastIt.kind === 'flag') env.w.document.querySelector('[data-a="rd-flag"]').click();
  else {
    A.setCnt(today, sCk, lastIt.id, lastIt.target);
    env.w.document.querySelector('[data-a="rd-next"]').click();
  }
  const readLink = env.w.document.querySelector('.finish a[href="#/q/khatm"]');
  ok(
    !!readLink && /Read your pages/.test(readLink.textContent),
    'after-ṣalāh finish offers "Read your pages" when khatm has pages left today'
  );
  K.log(1, K.khatm().share, 'read');
  visit(env, '#/r/salah/' + (sItems.length - 1) + '/fajr');
  env.w.document.querySelector('[data-a="rd-next"]').click();
  ok(
    !env.w.document.querySelector('.finish a[href="#/q/khatm"]'),
    'after-ṣalāh finish hides "Read your pages" once today’s share is read'
  );

  /* 10. Backup & data page removal + erase-everything drops downloaded pages */
  const dlCalls = [];
  A.N.has = true;
  const origCall = A.N.call;
  let mockHave = ['qp20.woff2', 'qp21.woff2'];
  A.N.call = function (fn, arg1, arg2) {
    if (fn === 'audioHave') return JSON.stringify(mockHave);
    if (fn === 'audioDownload') {
      dlCalls.push({ list: JSON.parse(arg1), tag: arg2 });
      if (arg2 === 'quran-drop') {
        mockHave = [];
        env.w.__native.onAudio(JSON.stringify({ tag: arg2, state: 'done', done: 2, total: 2 }));
      }
      return;
    }
    return origCall.apply(this, arguments);
  };
  visit(env, '#/settings/data');
  ok(
    !!env.w.document.querySelector('[data-a="q-drop-pages"]'),
    'Backup & data offers removing downloaded Qurʾān pages'
  );
  K.dropPages();
  ok(
    dlCalls.length === 1 &&
      dlCalls[0].tag === 'quran-drop' &&
      dlCalls[0].list.length === 2 &&
      dlCalls[0].list.every((x) => x.u === 'drop:') &&
      K.downloaded().length === 0,
    'dropPages deletes downloaded Qurʾān pages alone via drop: protocol'
  );
  mockHave = ['qp20.woff2'];
  A.acts.wipe();
  env.w.document.querySelector('.confirm-actions [data-ok]').click();
  ok(
    dlCalls.length === 2 && !K.everRead() && !K.khatm().on,
    'erase-everything clears Qurʾān data and downloaded pages'
  );
  A.N.call = origCall;
  env.w.close();

  /* 11. Tarāwīḥ reckoning over 29-night and 30-night Ramaḍān + reminders */
  for (const [iso, wantLen] of [
    ['2026-02-20T21:00:00Z', 30],
    ['2027-02-20T21:00:00Z', 29]
  ]) {
    const tEnv = boot(iso, settled),
      tA = tEnv.w.A,
      tK = tA.quran,
      ri = tA.ramadanInfo();
    const len = ri.len;
    ok(len === wantLen, 'Ramaḍān at ' + iso.slice(0, 10) + ' has ' + wantLen + ' nights (got ' + len + ')');
    tA.S.quran.tw.way = 'imam';
    let monotonic = true,
      prevTo = 0;
    for (let n = 1; n <= len; n++) {
      const r = tK.tarawih(n);
      if (!r || r.from !== prevTo + 1 || r.to < r.from || r.to > 240) monotonic = false;
      prevTo = r.to;
    }
    ok(monotonic && prevTo === 240, 'tarāwīḥ reckoning covers quarters 1..240 evenly over ' + len + ' nights');
    /* leading with halves + early khatm night 27 */
    tA.S.quran.tw.way = 'lead';
    tA.S.quran.tw.end = 27;
    const n27 = tK.tarawih(27);
    ok(n27.to === 240, 'khatm on night 27 reaches quarter 240 on night 27');
    tA.S.quran.tw.end = 0;
    tA.S.quran.tw.part = 1;
    const h1 = tK.twMine(tK.tarawih(1));
    tA.S.quran.tw.part = 2;
    const h2 = tK.twMine(tK.tarawih(1));
    ok(
      h1.from === 1 && h2.from === h1.to + 1 && h2.to === tK.tarawih(1).to,
      'two-imam halves partition the night cleanly'
    );
    /* reminders for tarāwīḥ (lead, imam, home) and khatm done-today skip */
    tA.S.quran.tw.part = 0;
    tA.S.quran.rem = { khatm: 'fajr', tw: 'dhuhr', hifz: 'asr' };
    const td = tA.today();
    const twRings = tK.ring(td, tA.pday(td));
    ok(
      twRings.some((r) => r.id === 'qtw-' + td && r.r === '#/q/tw'),
      'tarāwīḥ reminder schedules for leading'
    );
    tA.S.quran.tw.way = 'home';
    ok(
      tK.ring(td, tA.pday(td)).some((r) => r.id === 'qtw-' + td && r.r === '#/quran/tarawih'),
      'tarāwīḥ reminder schedules for home'
    );
    tK.begin(30, 1, 'day');
    ok(
      tK.ring(td, tA.pday(td)).some((r) => r.id === 'qkhatm-' + td),
      'khatm reminder fires when pages remain today'
    );
    tK.log(1, tK.khatm().share, 'read');
    ok(
      !tK.ring(td, tA.pday(td)).some((r) => r.id === 'qkhatm-' + td),
      'khatm reminder stays quiet once today’s share is read'
    );
    tEnv.w.close();
  }

  /* 12. Qiyām al-layl outside Ramaḍān vs Tarāwīḥ inside Ramaḍān — both edges, Hijri adjustment, search & history */
  {
    const base = JSON.parse(JSON.stringify(settled));
    base.ramadan = {
      skip: {},
      taraweeh: { '2026-02-20': 8 },
      khatm: { juz: {}, done: 0 },
      owed: 0,
      owedFrom: '',
      fitr: {}
    };
    base.quran = base.quran || {};
    base.quran.tw = { way: 'home', rak: 8, part: 0, end: 0, to: {} };
    base.quran.rem = { khatm: '', tw: 'dhuhr', hifz: '' };
    /* Find exact first and last civil days of Ramaḍān 1448 using the app's own Hijri calendar */
    const probe = boot('2027-02-20T12:00:00Z', base);
    const info = probe.w.A.ramadanInfo();
    const R1 = info.start;
    const R0 = probe.w.A.shift(R1, -1);
    const RL = probe.w.A.shift(R1, info.len - 1);
    const S1 = probe.w.A.shift(RL, 1);
    const r0Mag = probe.w.A.pday(R0).maghrib;
    const rlMag = probe.w.A.pday(RL).maghrib;
    const rlIsha = probe.w.A.pday(RL).isha;
    probe.w.close();

    /* Edge 1a: daytime of last day of Shaʿbān (before Maghrib) -> Qiyām al-layl */
    {
      const e = boot(new Date(r0Mag - 3600000).toISOString(), base),
        eA = e.w.A;
      ok(!eA.isRamadanNow(), 'before Maghrib on last day of Shaʿbān is outside Ramaḍān');
      ok(eA.nightPrayerName() === 'Qiyām al-layl', 'before Maghrib on last day of Shaʿbān says Qiyām al-layl');
      visit(e, '#/quran');
      const pill = e.w.document.querySelector('.qh-ways a[href="#/quran/tarawih"]');
      ok(pill && pill.textContent.includes('Qiyām al-layl'), 'Qurʾān home pill says Qiyām al-layl before Ramaḍān');
      visit(e, '#/quran/tarawih');
      ok(
        e.w.document.querySelector('h1').textContent.trim() === 'Qiyām al-layl',
        'Qurʾān night-prayer page says Qiyām al-layl before Ramaḍān'
      );
      ok(
        e.w.document.body.textContent.includes('Recent nights') &&
          eA.quran.nightHistory().some((x) => x.k === '2026-02-20'),
        'past Tarāwīḥ history stays visible under Qiyām al-layl'
      );
      /* Search: both words always find #/quran/tarawih, titled Qiyām al-layl outside Ramaḍān */
      const byTw = eA.searchAll('tarawih').list.find((x) => x.d.href === '#/quran/tarawih');
      const byQy = eA.searchAll('qiyam').list.find((x) => x.d.href === '#/quran/tarawih');
      ok(byTw && byTw.d.t === 'Qiyām al-layl', 'searching tarawih outside Ramaḍān finds Qiyām al-layl');
      ok(byQy && byQy.d.t === 'Qiyām al-layl', 'searching qiyam outside Ramaḍān finds Qiyām al-layl');
      /* Arabic mode */
      eA.S.prefs.lang = 'ar';
      eA.applyLang();
      ok(eA.nightPrayerName() === 'قيام الليل', 'Arabic outside Ramaḍān says قيام الليل');
      ok(
        eA.searchAll('تراويح').list.some((x) => x.d.href === '#/quran/tarawih') &&
          eA.searchAll('قيام الليل').list.some((x) => x.d.href === '#/quran/tarawih'),
        'Arabic search finds night prayer by both تراويح and قيام الليل'
      );
      e.w.close();
    }

    /* Edge 1b: evening the month begins (after Maghrib on last day of Shaʿbān) -> Tarāwīḥ */
    {
      const e = boot(new Date(r0Mag + 1800000).toISOString(), base),
        eA = e.w.A;
      ok(eA.isRamadanNow(), 'after Maghrib on evening Ramaḍān begins is inside Ramaḍān');
      ok(eA.nightPrayerName() === 'Tarāwīḥ', 'evening Ramaḍān begins says Tarāwīḥ');
      visit(e, '#/quran');
      const pill = e.w.document.querySelector('.qh-ways a[href="#/quran/tarawih"]');
      ok(pill && pill.textContent.includes('Tarāwīḥ'), 'Qurʾān home pill switches to Tarāwīḥ on evening 1 Ramaḍān');
      const byQy = eA.searchAll('qiyam').list.find((x) => x.d.href === '#/quran/tarawih');
      ok(byQy && byQy.d.t === 'Tarāwīḥ', 'searching qiyam in Ramaḍān finds Tarāwīḥ');
      /* Reminder on R0 evening (night 1 of Ramaḍān) says Tarāwīḥ tonight */
      const remR0 = eA.quran.ring(R0, eA.pday(R0)).find((r) => r.id === 'qtw-' + R0);
      ok(remR0 && remR0.t === 'Tarāwīḥ tonight', 'reminder on evening Ramaḍān begins says Tarāwīḥ tonight');
      e.w.close();
    }

    /* Edge 2a: daytime of last day of Ramaḍān (before Maghrib) -> Tarāwīḥ */
    {
      const e = boot(new Date(rlMag - 3600000).toISOString(), base),
        eA = e.w.A;
      ok(eA.isRamadanNow(), 'daytime of last day of Ramaḍān is still Ramaḍān');
      /* a night of Ramaḍān with prayer logged on the Night page too: tarāwīḥ is logged and taken back all the same */
      const last = eA.shift(RL, -1);
      eA.S.nights[last] = { dhikr: false, pray: true, rak: 8, witr: false };
      visit(e, '#/quran/tarawih');
      const press = () => eA.acts['tw-log'](e.w.document.querySelector('[data-a="tw-log"][data-v="8"]'));
      press();
      ok(eA.quran.nightRak(last) === 8, 'tarāwīḥ is logged');
      press();
      ok(eA.quran.nightRak(last) === 0 && eA.S.nights[last].rak === 8, 'tarāwīḥ is taken back in Ramaḍān');
      /* two rakʿahs chosen on an ordinary night do not become the plan of tarāwīḥ */
      eA.S.quran.tw.rak = 2;
      eA.rerender();
      const chip = e.w.document.querySelector('[data-a="tw-rak"][aria-pressed="true"]');
      ok(!eA.quran.canLead().length || (chip && chip.dataset.v === '8'), 'tarāwīḥ is not planned as two rakʿahs');
      ok(eA.nightPrayerName() === 'Tarāwīḥ', 'daytime of last day of Ramaḍān still says Tarāwīḥ');
      e.w.close();
    }

    /* Edge 2b: night Ramaḍān ends (after Maghrib / after ʿIshāʾ on last day of Ramaḍān = Laylat al-ʿĪd) -> Qiyām al-layl */
    {
      const e = boot(new Date(rlIsha + 1800000).toISOString(), base),
        eA = e.w.A;
      ok(!eA.isRamadanNow(), 'after Maghrib on last day of Ramaḍān (ʿĪd night) is outside Ramaḍān');
      ok(eA.nightPrayerName() === 'Qiyām al-layl', 'night Ramaḍān ends switches immediately to Qiyām al-layl');
      visit(e, '#/quran/tarawih');
      ok(
        e.w.document.querySelector('h1').textContent.trim() === 'Qiyām al-layl',
        'Qurʾān night-prayer page switches to Qiyām al-layl on ʿĪd night'
      );
      /* Reminder on RL evening (ʿĪd night) says Qiyām al-layl tonight */
      const remRL = eA.quran.ring(RL, eA.pday(RL)).find((r) => r.id === 'qtw-' + RL);
      ok(remRL && remRL.t === 'Qiyām al-layl tonight', 'reminder on night Ramaḍān ends says Qiyām al-layl tonight');
      /* one chosen in Ramaḍān ends with it, and rings again in the next */
      eA.S.quran.rem.twRam = true;
      ok(!eA.quran.ring(RL, eA.pday(RL)).some((r) => r.id === 'qtw-' + RL), 'tarāwīḥ at home stops with Ramaḍān');
      ok(
        eA.quran.ring(R0, eA.pday(R0)).some((r) => r.id === 'qtw-' + R0),
        'tarāwīḥ at home rings on a night of Ramaḍān'
      );
      eA.S.quran.rem.twRam = false;
      /* Logging a Qiyām al-layl night outside Ramaḍān keeps the unified history */
      const logBtn = e.w.document.querySelector('[data-a="tw-log"][data-v="8"]');
      ok(logBtn && !logBtn.disabled, 'Qiyām al-layl log button is enabled after ʿIshāʾ outside Ramaḍān');
      eA.acts['tw-log'](logBtn);
      const nights = () => eA.quran.nightHistory().map((x) => x.k + ' ' + x.rak);
      ok(
        eA.S.nights[RL].pray && nights().join() === RL + ' 8,2026-02-20 8',
        'logging Qiyām al-layl joins one history with past Ramaḍān nights: ' + nights()
      );
      /* one night, one record: taken back on the Night page, it is taken back here, and the reminder returns */
      visit(e, '#/night');
      eA.acts['night-rak']({ dataset: { v: '8' } });
      ok(
        !eA.quran.nightRak(RL) && nights().join() === '2026-02-20 8' && !eA.S.nights[RL],
        'a night taken back on the Night page is not left prayed on the Qiyām page'
      );
      eA.acts['night-rak']({ dataset: { v: '4' } });
      ok(eA.quran.nightRak(RL) === 4, 'a night logged on the Night page is seen on the Qiyām page');
      visit(e, '#/quran/tarawih');
      eA.acts['tw-log']({ dataset: { v: '4' } });
      ok(!eA.S.nights[RL] && !eA.quran.nightRak(RL), 'and can be taken back there');
      /* what 14.24.0 wrote twice is read once */
      eA.S.ramadan.taraweeh[eA.shift(RL, 20)] = 8;
      ok(
        !nights().join().includes(eA.shift(RL, 20)),
        'a night 14.24.0 left behind after it was taken back is not shown'
      );
      e.w.close();
    }

    /* a crafted or damaged backup: only a number of rakʿahs is kept */
    {
      const st = JSON.parse(JSON.stringify(base));
      st.nights = { '2026-05-01': { pray: true, rak: ['<b>9</b>'] }, '2026-05-02': { pray: true, rak: 8 } };
      st.ramadan.taraweeh = { '2026-02-20': '<b>8</b>', '2026-02-21': 1e9, x: 8 };
      const e = boot('2026-11-02T12:00:00Z', st);
      ok(
        e.w.A.S.nights['2026-05-01'].rak === 0 &&
          e.w.A.S.nights['2026-05-02'].rak === 8 &&
          JSON.stringify(e.w.A.S.ramadan.taraweeh) === '{"2026-02-21":200}',
        'rakʿahs from a file are numbers, or nothing'
      );
      e.w.close();
    }

    /* Edge 3: user Hijri day adjustment (+1 / -1) shifts both edges */
    {
      const adjState = JSON.parse(JSON.stringify(base));
      adjState.prefs = Object.assign({}, base.prefs, { hijriAdj: -1 });
      /* With hijriAdj = -1, R1 arrives one day later, so R0 evening is still Shaʿbān */
      const e1 = boot(new Date(r0Mag + 1800000).toISOString(), adjState);
      ok(!e1.w.A.isRamadanNow(), 'hijriAdj -1 delays the Ramaḍān start edge by one day');
      /* And RL evening is now still the last night of Ramaḍān (Tarāwīḥ) */
      const e2 = boot(new Date(rlMag + 1800000).toISOString(), adjState);
      ok(e2.w.A.isRamadanNow(), 'hijriAdj -1 delays the Ramaḍān end edge by one day');
      e1.w.close();
      e2.w.close();
    }
    void S1;
  }

  /* 13. Sheet back-navigation (Fiqh answers & principles): no .back pill collision, multi-level trail,
     quick double-back, phone Back key, reduced motion, Arabic, and principle share + A+ button */
  {
    const e = boot('2026-11-02T12:00:00Z', settled),
      eA = e.w.A,
      doc = e.w.document;
    visit(e, '#/answers/fast');
    eA.answerSheet('adhan-fajr-food-in-hand');
    let fa = doc.querySelector('.fa-sheet .fa-a');
    ok(fa && !fa.classList.contains('back'), 'initial answer sheet content has no .back class');
    /* Step 2: open principle from inside the answer */
    eA.answerSheet('certainty-over-doubt');
    ok(
      doc.querySelector('.fa-sheet .sh-h h3').textContent.includes('Certainty'),
      'principle replaces answer inside the same sheet'
    );
    ok(
      !!doc.querySelector('.fa-sheet [data-a="fa-share"][data-id="certainty-over-doubt"]'),
      'principle sheet offers Share this principle'
    );
    /* Step 3: open another answer from "Answers that rest on it" */
    const inner = doc.querySelector('.fa-sheet .sh-b [data-a="fa-open"], .fa-sheet .sh-b [data-a]');
    inner.focus();
    eA.answerSheet('eating-forgetfully');
    ok(
      doc.querySelector('.sheet.fa-sheet').contains(doc.activeElement),
      'the keyboard stays in the sheet when its content is replaced, so Escape still closes it'
    );
    /* Back one level (to principle) */
    eA.acts['fa-back']();
    fa = doc.querySelector('.fa-sheet .fa-a');
    ok(
      fa && !fa.classList.contains('back') && doc.querySelector('.fa-sheet .sh-h h3').textContent.includes('Certainty'),
      'going back to principle never applies global .back pill class to .fa-a'
    );
    /* Back again (to first answer) + quick double-back must not throw */
    let threw = false;
    try {
      eA.acts['fa-back']();
      eA.acts['fa-back']();
      eA.acts['fa-back']();
    } catch (err) {
      threw = true;
    }
    fa = doc.querySelector('.fa-sheet .fa-a');
    ok(!threw && fa && !fa.classList.contains('back'), 'quick double back returns cleanly to root without throwing');
    ok(doc.querySelector('.fa-sheet [data-a="fa-back"]').hidden, 'back arrow hides at root of trail');

    /* Phone Back key steps back through trail levels before closing the sheet */
    eA.answerSheet('certainty-over-doubt');
    eA.answerSheet('eating-forgetfully');
    ok(eA.handleBack() === true && !!doc.querySelector('.fa-sheet:not(.out)'), 'phone back steps from level 3 to 2');
    ok(doc.querySelector('.fa-sheet .sh-h h3').textContent.includes('Certainty'), 'phone back landed on principle');
    ok(eA.handleBack() === true && !!doc.querySelector('.fa-sheet:not(.out)'), 'phone back steps from level 2 to 1');
    ok(doc.querySelector('.fa-sheet .sh-h h3').textContent.includes('Fajr'), 'phone back landed on original answer');
    ok(eA.handleBack() === true && !doc.querySelector('.fa-sheet:not(.out)'), 'phone back closes sheet at root');

    /* Reduced motion: no transition modifier classes added on forward/back */
    eA.S.prefs.motion = false;
    eA.answerSheet('adhan-fajr-food-in-hand');
    eA.answerSheet('certainty-over-doubt');
    eA.acts['fa-back']();
    fa = doc.querySelector('.fa-sheet:not(.out) .fa-a');
    ok(
      fa && !fa.classList.contains('fa-fwd') && !fa.classList.contains('fa-bwd') && !fa.classList.contains('back'),
      'reduced motion adds no slide animation classes on sheet navigation'
    );
    eA.closeSheets();

    /* Arabic mode: forward & back cleanly */
    eA.S.prefs.motion = true;
    eA.S.prefs.lang = 'ar';
    eA.applyLang();
    eA.answerSheet('adhan-fajr-food-in-hand');
    eA.answerSheet('certainty-over-doubt');
    eA.acts['fa-back']();
    fa = doc.querySelector('.fa-sheet:not(.out) .fa-a');
    ok(fa && !fa.classList.contains('back'), 'Arabic sheet back leaves .fa-a clean');

    /* Share sheet A+ button toggles larger text without closing sheet */
    const shareBtn = doc.querySelector('.fa-sheet:not(.out) [data-a="fa-share"]');
    ok(!!shareBtn, 'share button present in Arabic answer sheet');
    eA.acts['fa-share'](shareBtn);
    const sizeBtn = doc.querySelector('.sheet:not(.out) [data-sh="size"]');
    ok(sizeBtn && sizeBtn.getAttribute('aria-pressed') === 'false', 'share sheet exposes A+ size toggle button');
    sizeBtn.click();
    ok(
      sizeBtn.getAttribute('aria-pressed') === 'true' && !!doc.querySelector('.sheet:not(.out) .shareprev'),
      'toggling A+ activates larger text without closing the share sheet'
    );
    e.w.close();
  }
}

setTimeout(function () {
  ok(global.__arEnv.w.__arCheck(), 'the reader is translated in Arabic mode');
  {
    const env = boot('2026-12-28T12:00:00Z', { prefs: { lang: 'en' } });
    const A = env.w.A;
    A.toast('Tap the page for the controls. Hold a verse to open it.', 'quran');
    ok(env.w.document.querySelector('#toast').classList.contains('on'), 'toast shown before language switch');
    A.S.prefs.lang = 'ar';
    A.applyLang();
    ok(
      !env.w.document.querySelector('#toast').classList.contains('on'),
      'switching to Arabic clears stale English toast'
    );
    for (const phrase of [
      'Tap the page for the controls. Hold a verse to open it.',
      'Remove downloaded recitations?',
      'Remove a city to add another.',
      'Translation unavailable',
      'Travel guide',
      'Fajr made up. May Allah accept it.',
      'Had you prayed Fajr?'
    ]) {
      const tr = A.T(phrase);
      ok(tr !== phrase && !/[A-Za-z]{3,}/.test(tr), 'Arabic translation present for: ' + phrase + ' => ' + tr);
    }
    env.w.close();
  }
  /* Every view inside a lazy bundle chunk must be mapped in ui.js ROUTE_CHUNK */
  {
    const bundleSrc = fs.readFileSync(path.join(ROOT, 'tools', 'bundle.py'), 'utf8');
    const uiSrc = fs.readFileSync(path.join(ROOT, 'web', 'js', 'ui.js'), 'utf8');
    const rcMatch = /var ROUTE_CHUNK = \{([^}]+)\}/.exec(uiSrc);
    ok(!!rcMatch, 'ROUTE_CHUNK present in ui.js');
    const rc = {};
    for (const m of rcMatch[1].matchAll(/(\w+)\s*:\s*'([^']+)'/g)) rc[m[1]] = m[2];
    for (const cm of bundleSrc.matchAll(/'([a-z-]+)'\s*:\s*\[([^\]]+)\]/g)) {
      const cname = cm[1];
      for (const fm of cm[2].matchAll(/'js\/([^']+)'/g)) {
        const src = fs.readFileSync(path.join(ROOT, 'web', 'js', fm[1]), 'utf8');
        for (const vm of src.matchAll(/A\.V\.(\w+)\s*=/g)) {
          ok(rc[vm[1]] === cname, 'lazy view ' + vm[1] + ' (' + fm[1] + ') mapped to chunk ' + cname);
        }
      }
    }
  }
  /* Upgraded printables: 1-year wall planner, masjid timetable, masjid after-salah, wasiyyah & reminder */
  {
    const env = boot('2026-12-28T12:00:00Z', {
      profile: { onboarded: true, name: 'Test User' },
      loc: { lat: 51.5074, lng: -0.1278, name: 'London', city: 'London', tz: 'Europe/London' },
      iqama: { on: true, mode: 'offset', masjid: 'Al-Noor Masjid', fajr: 20, dhuhr: 15, asr: 15, maghrib: 5, isha: 15 }
    });
    const A = env.w.A;
    /* the waṣiyyah is spoken of at the right time only: not in the first days; then to begin, to finish, and once a year */
    const wCard = () => env.w.document.querySelector('.wasiyyah-card');
    visit(env, '#/');
    ok(!wCard(), 'the waṣiyyah is not spoken of on the first day');
    A.S.profile.since = '2026-12-01';
    ok(A.will.ask() === 'begin', 'after the first days it is offered');
    visit(env, '#/settings');
    visit(env, '#/');
    ok(wCard() && wCard().dataset.at === 'begin', 'the waṣiyyah card offers to begin');
    A.acts['wasiyyah-open']();
    ok(env.w.location.hash === '#/wasiyyah', 'the card opens the waṣiyyah');
    visit(env, '#/');
    A.acts['wasiyyah-later'](wCard().querySelector('[data-a="wasiyyah-later"]'));
    ok(!wCard() && A.will.ask() === '' && A.S.hints.willLater === '2026-12-28', 'Later is quiet');
    A.S.hints.willLater = '2026-11-20';
    ok(A.will.ask() === 'begin', 'and is over after thirty days');
    const wRec = Object.assign(A.will.blank(), { name: 'Test User', custodian: 'Yusuf', made: '2026-12-01' });
    const keepRec = (seen) =>
      env.w.localStorage.setItem('adhkar.wasiyyah.v1', JSON.stringify(Object.assign({}, wRec, { seen })));
    keepRec('2026-12-26');
    ok(A.will.ask() === '', 'just left half done: nothing is said');
    keepRec('2026-12-10');
    ok(A.will.ask() === 'go' && A.will.count(A.will.read()) === 1, 'after a week: to go on with it');
    A.will.PARTS.forEach((p) => (wRec.none[p] = 1));
    keepRec('2026-12-10');
    ok(A.will.ask() === '', 'complete: nothing is said');
    keepRec('2025-12-20');
    ok(A.will.ask() === 'still', 'a year on: is it still true?');
    visit(env, '#/settings');
    visit(env, '#/');
    A.acts['wasiyyah-later'](wCard().querySelector('[data-a="wasiyyah-later"]'));
    ok(A.will.ask() === '' && A.will.read().seen === '2026-12-28', 'still true: read today');
    keepRec('2025-12-20');
    visit(env, '#/settings');
    visit(env, '#/');
    A.acts['wasiyyah-off'](wCard().querySelector('[data-a="wasiyyah-off"]'));
    ok(A.S.prefs.wasiyyahReminder === false && !wCard(), 'the small cross turns it off');
    visit(env, '#/settings/notifications');
    const wSw = env.w.document.querySelector('[data-a="wasiyyah-rem-on"]');
    ok(!!wSw && wSw.getAttribute('aria-checked') === 'false', 'Settings shows Waṣiyyah reminder switch off');
    A.acts['wasiyyah-rem-on'](wSw);
    ok(A.S.prefs.wasiyyahReminder === true && !A.S.hints.willLater, 'turned on again in Settings');
    /* what is read from a file is never trusted as it stands */
    const odd = A.will.clean({
      name: 5,
      fam: { son: 1e9, '<b>': 2, wife: -1 },
      own: 'x',
      gf: 'z',
      none: { me: 1, q: 1 }
    });
    ok(
      odd.name === '' && odd.fam.son === 30 && Object.keys(odd.fam).length === 1 && odd.own.length === 0 && !odd.none.q,
      'a waṣiyyah from elsewhere is put into shape'
    );
    /* never in the plain backup */
    keepRec('2026-12-10');
    ok(
      !/Yusuf/.test(JSON.stringify(A.S)) && !(A.backup && /Yusuf/.test(String(A.backup()))),
      'not in the plain backup'
    );
    A.will.erase();
    ok(A.will.read() === null, 'erased');
    A.exporting = 'Adhkar-Wasiyyah-Sealed.html';
    env.w.__native.onExported(true);
    ok(!A.S.hints.lastBackupAt, 'a sealed waṣiyyah does not count as a backup');
    A.exporting = 'adhkar-backup-2026-12-28.json';
    env.w.__native.onExported(true);
    ok(A.S.hints.lastBackupAt > 0, 'a backup does');

    /* Hands-free / Adhkār audio floating speed glass pill (fast & slow speeds + persistence) */
    A.audio.setRate(1);
    visit(env, '#/r/morning/0');
    const rateBtn = env.w.document.querySelector('.au .au-rate');
    if (rateBtn) {
      A.acts['au-rate'](rateBtn);
      const rpop = env.w.document.querySelector('.au .au-rpop');
      const rOpts = rpop ? [...rpop.querySelectorAll('[data-a="au-rate-pick"]')] : [];
      ok(
        rOpts.length === 6 && rOpts.map((b) => +b.dataset.v).join(',') === '0.75,1,1.25,1.5,1.75,2',
        'adhkār / hands-free floating speed pill offers 0.75x through 2x directly'
      );
      A.acts['au-rate-pick'](rOpts.find((b) => +b.dataset.v === 1.75));
      ok(
        A.S.prefs.auRate === 1.75 && rateBtn.classList.contains('on') && !env.w.document.querySelector('.au-rpop.open'),
        'picking 1.75x persists speed, highlights chip and closes pill'
      );
    }
    A.audio.setRate(2);
    ok(A.S.prefs.auRate === 2, 'adhkār / hands-free audio supports up to 2x speed');
    A.audio.setRate(1);

    /* Searchable alphabetically ordered in-card Reciter Picker */
    visit(env, '#/quran');
    A.acts['q-voice']();
    A.acts['q-reciter']();
    const picker = env.w.document.querySelector('.sheet.q-rs.is-picking .q-rs-all');
    const rpRows = picker ? [...picker.querySelectorAll('.q-rp-row')] : [];
    ok(rpRows.length === A.kahfReciters.length, 'reciter picker renders all 36 reciters');
    const firstNames = rpRows.slice(0, 3).map((r) => r.querySelector('.q-rp-name').textContent.replace(/\u2060/g, ''));
    ok(
      firstNames[0].includes('Abd al-Bāsiṭ') && firstNames[2].includes('Abd al-Muḥsin'),
      'reciter picker displays reciters in alphabetical order'
    );
    const rpIn = picker.querySelector('.q-rp-in');
    rpIn.value = 'afasy';
    rpIn.dispatchEvent(new env.w.Event('input', { bubbles: true }));
    const visAfasy = rpRows.filter((r) => !r.hidden);
    ok(
      visAfasy.length === 1 && visAfasy[0].dataset.v === 'afs',
      'reciter search matches common English spelling (afasy) instantly'
    );
    rpIn.value = 'husary';
    rpIn.dispatchEvent(new env.w.Event('input', { bubbles: true }));
    const visHus = rpRows.filter((r) => !r.hidden);
    ok(visHus.length === 3, 'reciter search matches alternate spelling (husary) across Murattal, Teaching & Mujawwad');
    rpIn.value = 'منشاوي';
    rpIn.dispatchEvent(new env.w.Event('input', { bubbles: true }));
    const visMin = rpRows.filter((r) => !r.hidden);
    ok(
      visMin.length === 2 && visMin.every((r) => r.dataset.v === 'min' || r.dataset.v === 'mmj'),
      'reciter search matches Arabic query across Murattal & Mujawwad'
    );
    rpIn.value = '';
    rpIn.dispatchEvent(new env.w.Event('input', { bubbles: true }));
    A.acts['q-rf'](picker.querySelector('[data-a="q-rf"][data-f="1"]'));
    ok(rpRows.filter((r) => !r.hidden).length === 4, 'Mujawwad filter narrows to the 4 taught & mujawwad recitations');
    A.acts['q-pick'](rpRows.find((r) => r.dataset.v === 'hus'));
    ok(
      A.S.jumuah.kahf.rec === 'hus' && !env.w.document.querySelector('.sheet.q-rs.is-picking'),
      'picking a reciter updates selection and returns to Recitation controls'
    );
    A.closeSheets();

    /* 1-Year Wall Planner */
    const yHtml = A.print.sheets('year', 0, { yearOff: 0 });
    const yBox = env.w.document.createElement('div');
    yBox.innerHTML = yHtml;
    ok(yBox.querySelectorAll('.pp-page.pp-year').length === 1, '1-year wall planner is a single A4 page');
    ok(yBox.querySelectorAll('.yp-mon').length === 12, '1-year wall planner contains all 12 months');
    ok(yBox.querySelectorAll('.yp-d').length === 365, '2026 wall planner contains all 365 days');
    ok(!yHtml.includes('Test User'), '1-year wall planner contains no personal data');

    /* Masjid-Grade Timetable */
    const tHtml = A.print.sheets('times', 0);
    const tBox = env.w.document.createElement('div');
    tBox.innerHTML = tHtml;
    ok(tBox.querySelectorAll('.pp-page.pp-tt').length === 1, 'monthly timetable emits 1 A4 page');
    ok(tHtml.includes('Al-Noor Masjid') && tHtml.includes('tt-iq'), 'timetable includes masjid name and iqāmah bar');

    /* Masjid Adhkār After Ṣalāh (all 13 verified verbatim items) */
    const sHtml = A.print.sheets('salah');
    const sBox = env.w.document.createElement('div');
    sBox.innerHTML = sHtml;
    ok(sBox.querySelectorAll('.ms-num').length === 13, 'masjid after-ṣalāh sheet renders all 13 verified items');
    ok(
      !!sBox.querySelector('.ms-trio-grid') && !!sBox.querySelector('.ms-only'),
      'tasbīḥ trio and Fajr-only badge present'
    );
    ok(sHtml.includes('Al-Noor Masjid'), 'masjid after-ṣalāh header shows configured masjid name');

    /* Morning booklet shows ×10 or ×100 for Lā ilāha illallāhu waḥdah with both sources */
    const mHtml = A.print.sheets('morning');
    ok(
      mHtml.includes('×10 or ×100') && mHtml.includes('3293') && mHtml.includes('2691'),
      'morning printable shows ×10 or ×100 with both 10x and 100x references'
    );

    /* Waṣiyyah 2-page printable & sub-route */
    visit(env, '#/print/wasiyyah');
    ok(
      env.w.document.querySelector('[data-a="pr-what"][data-w="wasiyyah"][aria-pressed="true"]') !== null,
      '#/print/wasiyyah selects Waṣiyyah directly'
    );
    const wHtml = A.print.sheets('wasiyyah');
    const wBox = env.w.document.createElement('div');
    wBox.innerHTML = wHtml;
    ok(wBox.querySelectorAll('.pp-page.pp-was').length === 2, 'Waṣiyyah printable emits 2 A4 pages');
    ok(!!wBox.querySelector('.was-handoff'), 'Waṣiyyah page 2 includes family sealed-copy hand-off slip');

    /* the code to the app: once on every sheet, and never on the private one */
    ['morning', 'salah', 'times', 'year', 'family', 'sunnah'].forEach((w) => {
      const h = A.print.sheets(w, 0, { yearOff: 0 });
      ok(
        h.split('class="pp-qr"').length === 2 && h.includes('https://bashyr18.github.io/adhkar/guide/#get'),
        w + ' printable carries one code to the guide'
      );
    });
    ok(!wHtml.includes('pp-qr'), 'the waṣiyyah carries no code');
    /* a sūrah runs on as a paragraph, its verse numbers between */
    ok(!/\(\d\) /.test(mHtml) && /<i>1<\/i>/.test(mHtml), 'transliteration and translation run on, by verse number');
    ok(
      tHtml.includes(' – ') || /tt-hright"><p>[^<\d]+ \d{4}/.test(tHtml),
      'timetable names its Hijri months, not a day'
    );

    env.w.close();
  }
  /* writing down what was prayed: one tap for several, yesterday's until Dhuhr, the adhkār that write their prayer */
  {
    const yest = '2026-11-16',
      today = '2026-11-17',
      lg = boot('2026-11-17T09:00:00Z', { ...settled, prayed: { [yest]: { fajr: 1, dhuhr: 1 } } }),
      B = lg.w.A,
      doc = lg.w.document,
      row = () => doc.querySelector('.log-row');
    visit(lg, '#/');
    ok(
      row() && /ʿAṣr, Maghrib and ʿIshāʾ/.test(row().textContent),
      'in the morning Today asks after yesterday’s prayers by name'
    );
    ok(!/missed/i.test(row().textContent), 'and never says that one was missed');
    B.acts['log-all'](row().querySelector('[data-a="log-all"]'));
    ok(Object.keys(B.S.prayed[yest]).length === 5 && !row(), 'one tap writes them down and the line goes');
    B.acts['log-undo']();
    ok(Object.keys(B.S.prayed[yest]).length === 2 && !!row(), 'and undo takes back only those');
    B.acts['log-later']();
    ok(!row(), 'put aside, it does not come back that day');
    B.setCnt(today, 'salah-fajr', '', 0);
    B.items('salah', 'fajr').forEach((it) => B.setCnt(today, 'salah-fajr', it.id, it.target || 1));
    ok(!!(B.S.prayed[today] || {}).fajr, 'the adhkār after Fajr, finished, write Fajr down');
    ok(
      B.logAsks(today) && !B.logAsks('2026-11-24') && B.logAsks('2026-11-27'),
      'unanswered, the evening asks on Fridays alone'
    );
    ok(!B.logAsks('2027-01-01'), 'and after five weeks not at all');
    lg.w.close();
    const eve = boot('2026-11-17T21:30:00Z', { ...settled, prayed: { [today]: { fajr: 1 } } }),
      E = eve.w.A;
    visit(eve, '#/');
    const all = eve.w.document.querySelector('.pd-all');
    ok(
      all && E.logAsk(today) && /Prayed them all/.test(E.logAsk(today).t),
      'in the evening the four still open have one button'
    );
    E.acts['log-all'](all);
    ok(!eve.w.document.querySelector('.pd-all') && !E.logAsk(today), 'which leaves with them, and nothing is asked');
    /* the Qurʾān's own reminder: pages being learnt are asked for each day, and kept among the notices only by choice */
    E.S.quran.rem.hifz = 'fajr';
    ok(!E.quran.rings(3).some((x) => /^qhifz/.test(x.id)), 'nothing memorised or learnt: nothing to be reminded of');
    E.quran.setLevel(582, 583, 1);
    let rings = E.quran.rings(3).filter((x) => /^qhifz/.test(x.id));
    ok(
      rings.length === 3 && /2 pages/.test(rings[0].b) && rings[0].stay === false,
      'pages being learnt ring every day'
    );
    E.S.quran.rem.stay = true;
    rings = E.quran.rings(3).filter((x) => /^qhifz/.test(x.id));
    ok(
      rings.every((x) => x.stay === true),
      'and wait until done when that is chosen'
    );
    E.S.prayed = {};
    E.S.excused.on = true;
    E.S.excused.since = today;
    E.S.profile.gender = 'f';
    ok(!E.unlogged(today).length && !E.logAsk(today), 'nothing is asked during a break');
    ok(!eve.errors.length && !lg.errors.length, 'logging runs cleanly ' + eve.errors.concat(lg.errors).join(' | '));
    eve.w.close();
  }
  /* ---------- tajwīd: the page, a verse, a rule, and practice that learns from its answers ---------- */
  {
    const t0 = new Date('2026-11-17T09:00:00Z').getTime(),
      day = 86400000,
      words = (w) => w.eval(fs.readFileSync(path.join(WEB, 'js/quran-text.js'), 'utf8')),
      BARE = { Undefined: /undefined|NaN|\[object/ };
    for (const lang of ['en', 'ar']) {
      const e = boot('2026-11-17T09:00:00Z', { ...settled, prefs: { ...settled.prefs, lang } }, words),
        T = e.w.A,
        U = T.tajwid.ui,
        doc = e.w.document,
        R = U.rules,
        press = (s) => doc.querySelector(s).click();
      let h = visit(e, '#/quran/tajwid');
      ok(!BARE.Undefined.test(h), lang + ': the tajwīd page has every word');
      ok(
        doc.querySelectorAll('.tj-chs .tj-row').length === Object.keys(R).length,
        lang + ': every rule is on the page, once'
      );
      ok(
        doc.querySelectorAll('.tj-prins .tj-p').length === U.principles.length && U.principles.length >= 9,
        lang + ': foundational tajwīd principles are on the page'
      );
      for (const pr of U.principles) {
        ok(
          [pr.n, pr.k, pr.d].every((p) => p && p.length === 2 && p[0] && /[\u0621-\u064a]/.test(p[1])) &&
            pr.pts.length >= 3 &&
            pr.p,
          pr.id + ' principle is complete in both languages with book pages'
        );
      }
      press('.tj-prins .tj-p[data-id="aqwa"]');
      ok(
        !!doc.querySelector('.tj-pts li') && !!doc.querySelector('.tj-mnem'),
        lang + ': principle sheet opens with key and points'
      );
      press('[data-a="tj-prin-share"]');
      ok(!!doc.querySelector('.sheet.pic .shareprev'), lang + ': principle opens its 8K share card');
      T.closeSheets();
      for (const r of Object.keys(R)) {
        const x = R[r],
          m = T.tajwid.read(e.w.QURAN_TEXT[x.x], x.x).find((y) => y.r === r);
        ok(
          [x.n, x.w, x.h].every((p) => p && p.length === 2 && p[0] && /[\u0621-\u064a]/.test(p[1])),
          r + ' is told in both languages'
        );
        ok(x.p > 20 && x.p < 200, r + ' has its page in the book');
        ok(m, r + ' is in its own example, ' + x.x);
        ok(m && U.why(m) && !BARE.Undefined.test(U.why(m)), lang + ': ' + r + ' says why');
        ok(
          U.chapters.some((c) => c[0] === x.g),
          r + ' belongs to a chapter'
        );
      }
      /* whatever is found in the Qurʾān can be explained */
      const silent = new Set(),
        K0 = Object.keys(e.w.QURAN_TEXT);
      for (let i = lang === 'en' ? 0 : 3; i < K0.length; i += 7)
        for (const m of T.tajwid.read(e.w.QURAN_TEXT[K0[i]], K0[i]))
          if (!R[m.r] || !U.why(m) || BARE.Undefined.test(U.why(m))) silent.add(m.r + ' ' + (m.why || ''));
      ok(!silent.size, lang + ': every mark has its reason: ' + [...silent].join(', '));
      /* a verse: the sheet, its chapters, the steps, a word and its rule */
      T.quran.ui.tajwid(2, 255);
      const first = doc.querySelector('.tj-card b').textContent;
      press('[data-a="tj-go"][data-d="1"]');
      ok(doc.querySelector('.tj-card b').textContent !== first, lang + ': the next rule comes');
      press('[data-a="tj-tab"][data-v="madd"]');
      ok(doc.querySelectorAll('.tj-page i.on').length, lang + ': a chapter shows its first place');
      const all = [...doc.querySelectorAll('.tj-v')].map((x) => x.textContent.replace(/\s+/g, ' ').trim())[0];
      ok(all === e.w.QURAN_TEXT['2:255'].replace(/\s+/g, ' ').trim(), lang + ': the verse is whole, letter for letter');
      /* sharing a rule from a verse and from its rule sheet opens the share card with real words */
      press('.tj-card [data-a="tj-share"]');
      ok(!!doc.querySelector('.sheet.pic .shareprev'), lang + ': a verse rule opens its share sheet');
      T.closeSheets();
      T.quran.ui.tajwid(2, 255);
      press('[data-a="tj-rule"]');
      ok(doc.querySelector('.tj-when'), lang + ': the rule opens from the verse');
      press('.tj-acts [data-a="tj-share"]');
      ok(!!doc.querySelector('.sheet.pic .shareprev'), lang + ': the rule sheet shares its card too');
      T.closeSheets();
      /* a whole round, each answered right */
      let nowOff = 0;
      const realPerfNow = e.w.performance.now.bind(e.w.performance);
      e.w.performance.now = () => realPerfNow() + nowOff;
      T.S.learn.tj = {};
      visit(e, '#/quran/tajwid');
      press('.tj-hero [data-a="tj-quiz"]');
      visit(e, '#/quran/tajwid/quiz');
      const Z = U.state();
      ok(Z.ask.length === 8 && new Set(Z.ask).size === 3, 'a first round teaches three rules: ' + Z.ask);
      ok(Z.ask.every((r, i) => !i || r !== Z.ask[i - 1]) || Z.ask.length > 8, 'never the same rule twice running');
      const answer = (right) => {
        const q = U.question();
        if (q.opts) {
          ok(
            q.opts.filter((o) => o.ok).length === 1 && new Set(q.opts.map((o) => o.t)).size === q.opts.length,
            'one answer is right, and no two are alike'
          );
          doc.querySelectorAll('.qz-opt')[q.opts.findIndex((o) => !!o.ok === right)].click();
        } else {
          const b = [...doc.querySelectorAll('button.tj-w')],
            hit = (x) =>
              T.tajwid
                .read(e.w.QURAN_TEXT[q.k], q.k)
                .some((m) => m.r === q.r && (m.w === +x.dataset.w || m.w + 1 === +x.dataset.w));
          (right ? b.find((x) => +x.dataset.w === q.m.w) : b.find((x) => !hit(x)) || b[0]).click();
        }
        return q;
      };
      for (let i = 0; i < 8; i++) {
        answer(true);
        ok(U.question().ok === true && doc.querySelector('[data-a="tj-next"]'), 'a right answer is known as right');
        if (i === 0) {
          press('[data-a="tj-next"]');
          ok(Z.i === 0, lang + ': an instant double-tap does not skip the explanation');
        }
        nowOff += 600;
        press('[data-a="tj-next"]');
      }
      ok(doc.querySelector('.qz-res') && Z.right === 8, lang + ': the round ends with what was done');
      ok(!BARE.Undefined.test(doc.getElementById('app').innerHTML), lang + ': and says it in words');
      ok(
        Object.values(T.S.learn.tj).every((x) => x.b === 1),
        'practising one day does not count as many: ' + JSON.stringify(T.S.learn.tj)
      );
      /* a wrong one goes back to the start, is remembered, and is asked again in the round */
      T.S.learn.tj = { izhar: { b: 1, at: t0 - 2 * day, r: 1 }, ikhfa: { b: 5, at: t0 - 2 * day, r: 9 } };
      press('[data-a="tj-again"]');
      const Z2 = U.state();
      ok(Z2.ask.includes('izhar') && !U.question().ok, 'what is due is asked');
      ok(Z2.ask.length === 8, 'a round is eight');
      const q = answer(false);
      if (q.pick != null && !q.ok) {
        ok(T.S.learn.tj[q.r].b === 0, 'a wrong answer sends the rule back');
        ok(Z2.ask.slice(Z2.i + 1).includes(q.r), 'and it returns before the round ends');
      }
      visit(e, '#/quran/tajwid');
      visit(e, '#/quran');
      ok(
        doc.querySelector('[href="#/quran/tajwid"]') && /tajw|تجويد/i.test(T.quran.ui.tajwidRow(1, 7)),
        lang + ': the way in is on the home and beneath a verse'
      );
      ok(
        T.searchAll(lang === 'en' ? 'tajweed' : 'تجويد').list.some((x) => x.d.href === '#/quran/tajwid'),
        lang + ': it is found by search'
      );
      ok(!e.errors.length, lang + ': tajwīd runs cleanly ' + e.errors.join(' | '));
      e.w.close();
    }
    /* what a damaged backup holds cannot break it, and of two devices the later answer is kept */
    const s = boot('2026-11-17T09:00:00Z', {
        ...settled,
        learn: {
          ...settled.learn,
          tj: {
            izhar: { b: 99, at: t0 + 9 * day },
            ikhfa: 'x',
            '<b>': { b: 1, at: 1 },
            iqlab: { b: '2', at: t0 - day }
          }
        }
      }),
      tj = s.w.A.S.learn.tj;
    ok(
      tj.izhar.b === 5 && tj.izhar.at <= t0 + 60000 && tj.iqlab.b === 2 && Object.keys(tj).length === 2,
      'the record of the rules is made sound: ' + JSON.stringify(tj)
    );
    s.w.close();
  }
  /* ---------- clearing a mistaken log, undo, and accidental delete guards across the app ---------- */
  {
    for (const lang of ['en', 'ar']) {
      const e = boot('2026-11-17T14:00:00Z', {
          ...settled,
          prefs: { ...settled.prefs, lang },
          cities: [
            {
              name: 'Makkah',
              country: 'Saudi Arabia',
              ar: 'مكة المكرمة',
              cc: 'SA',
              tz: 'Asia/Riyadh',
              lat: 21.42,
              lng: 39.82
            }
          ],
          qada: { fajr: 2, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, made: 0 },
          journal: { items: [{ id: 'd1', text: 'Guidance', tag: '', since: '2026-11-10' }], nudge: {} },
          recent: ['kursi']
        }),
        A = e.w.A,
        doc = e.w.document;
      /* Qurʾān: logged page can be unmarked later from the reader, and from Progress, both with Undo */
      visit(e, '#/q/42');
      const doneBtn = doc.querySelector('#qrDone');
      A.acts['q-done'](doneBtn);
      ok(A.quran.on(A.today()) === 1, lang + ': page 42 marked as read');
      /* toast gone: tapping Done again asks to unmark */
      A.acts['q-done'](doneBtn);
      ok(
        !!doc.querySelector('.sheet:not(.out) [data-ok]') && A.quran.on(A.today()) === 1,
        lang + ': unmarking asks first'
      );
      doc.querySelector('.sheet:not(.out) [data-ok]').click();
      ok(
        A.quran.on(A.today()) === 0 && !!doc.querySelector('#toast [data-a="q-undo"]'),
        lang + ': page 42 unmarked with Undo'
      );
      doc.querySelector('#toast [data-a="q-undo"]').click();
      ok(A.quran.on(A.today()) === 1, lang + ': Undo restores unmarked page');
      /* from Progress 30-day chart: unmark a mistaken range and undo */
      A.quran.log(43, 45, 'read');
      visit(e, '#/quran/progress');
      doc.querySelector('[data-a="q-gby"][data-v="day"]').click();
      ok(!!doc.querySelector('[data-a="q-day-edit"]'), lang + ': 30-day progress offers Edit on logged day');
      doc.querySelector('[data-a="q-day-edit"]').click();
      const form = doc.querySelector('.sheet:not(.out) form.qr-range');
      form.querySelectorAll('input')[0].value = 43;
      form.querySelectorAll('input')[1].value = 45;
      form.dispatchEvent(new e.w.Event('submit', { bubbles: true, cancelable: true }));
      ok(
        JSON.stringify(A.S.quran.days[A.today()]) === '[42]' && !!doc.querySelector('#toast [data-a="q-day-undo"]'),
        lang + ': Progress clears mistaken page range and offers Undo'
      );
      doc.querySelector('#toast [data-a="q-day-undo"]').click();
      ok(A.quran.on(A.today()) === 4, lang + ': Progress Undo puts the pages back');
      /* Tracker: removing a recent session asks first, debits counts, and offers Undo */
      visit(e, '#/tracker');
      A.S.tasbih.total = 33;
      A.S.tasbih.days[A.today()] = 33;
      A.S.tasbih.per = { subhanallah: 33 };
      A.S.tasbih.pd = { [A.today()]: { subhanallah: 33 } };
      A.S.tasbih.log = [{ t: Date.now(), id: 'subhanallah', n: 33 }];
      visit(e, '#/tracker');
      doc.querySelector('[data-a="trk-del-log"]').click();
      ok(
        A.S.tasbih.total === 33 && !!doc.querySelector('.sheet:not(.out) [data-ok]'),
        lang + ': removing session asks first'
      );
      doc.querySelector('.sheet:not(.out) [data-ok]').click();
      ok(A.S.tasbih.total === 0 && !A.S.tasbih.log.length, lang + ': confirmed session removal debits totals');
      doc.querySelector('#toast [data-a="trk-undo"]').click();
      ok(A.S.tasbih.total === 33 && A.S.tasbih.log.length === 1, lang + ': tracker Undo restores removed session');
      /* Saved city: removes cleanly without a modal, and Undo restores it */
      A.acts['forget-city']({ dataset: { i: '0' } });
      ok(
        !A.S.cities.length && !!doc.querySelector('#toast [data-a="forget-city-undo"]'),
        lang + ': removing saved city offers Undo'
      );
      doc.querySelector('#toast [data-a="forget-city-undo"]').click();
      ok(A.S.cities.length === 1 && A.S.cities[0].name === 'Makkah', lang + ': city Undo restores it in place');
      /* Make-up prayer: Undo restores owed and made counts */
      A.acts['qd-pray']({ dataset: { k: 'fajr' } });
      ok(A.S.qada.fajr === 1 && A.S.qada.made === 1, lang + ': make-up prayer logged');
      doc.querySelector('#toast [data-a="qd-undo"]').click();
      ok(A.S.qada.fajr === 2 && A.S.qada.made === 0, lang + ': make-up prayer Undo restores both counts');
      /* Duʿāʾ answered: Undo returns it to asking */
      A.acts['dua-done']({ dataset: { id: 'd1' } });
      ok(!!A.S.journal.items[0].done, lang + ': duʿāʾ marked answered');
      doc.querySelector('#toast [data-a="dua-undo"]').click();
      ok(!A.S.journal.items[0].done, lang + ': duʿāʾ Undo returns it to asking');
      /* On-screen dhikr defaults: prompts before resetting */
      A.S.prefs.nudge.every = 90;
      A.acts['nudge-reset']();
      ok(
        A.S.prefs.nudge.every === 90 && !!doc.querySelector('.sheet:not(.out) [data-ok]'),
        lang + ': nudge reset asks first'
      );
      doc.querySelector('.sheet:not(.out) [data-ok]').click();
      ok(A.S.prefs.nudge.every !== 90, lang + ': confirmed nudge reset restores defaults');
      /* Recent searches clear: offers Undo */
      visit(e, '#/search');
      A.acts['sr-forget']();
      ok(!A.S.recent.length && !!doc.querySelector('#toast [data-a="sr-undo"]'), lang + ': search clear offers Undo');
      doc.querySelector('#toast [data-a="sr-undo"]').click();
      ok(A.S.recent.length === 1, lang + ': search Undo restores history');
      /* Waṣiyyah item delete: empty deletes at once, filled prompts first */
      visit(e, '#/wasiyyah/money');
      A.acts['ws-add']({ dataset: { k: 'debts', n: '' } });
      A.acts['ws-del']({ dataset: { k: 'debts', i: '0' } });
      ok(!doc.querySelector('.sheet:not(.out) [data-ok]'), lang + ': removing a blank waṣiyyah row needs no prompt');
      A.acts['ws-add']({ dataset: { k: 'debts', n: 'Car loan' } });
      A.acts['ws-del']({ dataset: { k: 'debts', i: '0' } });
      ok(!!doc.querySelector('.sheet:not(.out) [data-ok]'), lang + ': removing a filled waṣiyyah row prompts first');
      doc.querySelector('.sheet:not(.out) [data-ok]').click();
      /* Unsaving an adhkar item offers Undo */
      visit(e, '#/r/morning/0');
      A.toggleSaved('morning', A.items('morning')[0].id);
      A.acts['rd-save']();
      ok(
        !A.isSaved('morning', A.items('morning')[0].id) && !!doc.querySelector('#toast [data-a="rd-resave"]'),
        lang + ': unsaving dhikr offers Undo'
      );
      doc.querySelector('#toast [data-a="rd-resave"]').click();
      ok(A.isSaved('morning', A.items('morning')[0].id), lang + ': dhikr unsave Undo puts it back');
      ok(!e.errors.length, lang + ': undo & delete guards run cleanly ' + e.errors.join(' | '));
      e.w.close();
    }
    /* Regression tests for review findings H1-H3, M1-M6, L1, L4 */
    {
      const e = boot('2026-11-02T09:00:00Z', {
          ...settled,
          ramadan: {
            skip: {},
            taraweeh: {},
            khatm: { juz: { 1: 1, 2: 1, 5: 1 }, done: 0 },
            owed: 0,
            owedFrom: '',
            fitr: {}
          }
        }),
        A = e.w.A,
        K = A.quran,
        doc = e.w.document;
      /* H1: unmarking a page or an empty range never wipes manual Ramaḍān juzʾ ticks */
      K.log(100, 101, 'read');
      K.unlog(100, 101);
      ok(
        A.S.ramadan.khatm.juz[1] && A.S.ramadan.khatm.juz[2] && A.S.ramadan.khatm.juz[5],
        'H1: unmarking pages preserves manual Ramaḍān juzʾ ticks'
      );
      K.unlog(200, 201);
      ok(
        A.S.ramadan.khatm.juz[1] && A.S.ramadan.khatm.juz[2] && A.S.ramadan.khatm.juz[5],
        'H1: unmarking an unlogged range preserves manual Ramaḍān juzʾ ticks'
      );
      /* M6: unlogging juzʾ-credited pages clears juzCredit so ticking again re-logs them */
      K.juzRead(5, true);
      const j5 = K.juz(5);
      ok(Object.keys(A.S.quran.juzCredit).length > 0, 'M6: juzRead credits pages');
      K.unlog(j5.p, j5.end);
      ok(Object.keys(A.S.quran.juzCredit).length === 0, 'M6: unlog clears juzCredit');
      K.juzRead(5, true);
      ok(A.quran.on(A.today()) >= 18, 'M6: re-ticking juzʾ 5 logs pages again');
      /* M2: K.led + K.unled restores due hifz reviews */
      A.S.quran.hifz = {};
      A.S.quran.verses = {};
      A.S.quran.pageStamp = {};
      A.S.quran.hifz[604] = [3, '2026-10-01', 7];
      A.S.quran.pageStamp[604] = 1000;
      const dueBefore = K.due().length;
      const ledUndo = K.led([112, 113, 114]);
      ok(K.due().length < dueBefore, 'M2: leading known sūrahs advances hifz review');
      K.unled(ledUndo);
      ok(K.due().length === dueBefore, 'M2: K.unled restores due hifz reviews');
      /* M3: unmarking page 50 rolls atDone back and Undo restores it */
      visit(e, '#/q/50');
      const dbtn = doc.querySelector('#qrDone');
      A.acts['q-done'](dbtn);
      ok(A.S.quran.atDone === 51, 'M3: marking page 50 advances atDone to 51');
      A.acts['q-done'](dbtn);
      doc.querySelector('.sheet:not(.out) [data-ok]').click();
      ok(A.S.quran.atDone === 50, 'M3: unmarking page 50 moves atDone back to 50');
      doc.querySelector('#toast [data-a="q-undo"]').click();
      ok(A.S.quran.atDone === 51, 'M3: Undo puts atDone back to 51');
      /* L4: unmarking a Kahf page preserves a hand-ticked Friday Kahf */
      const f = A.jumuah();
      if (f && f.key) {
        A.S.jumuah.days[f.key] = { kahf: Date.now() };
        K.log(293, 293, 'read');
        K.unlog(293, 293);
        ok(!!A.S.jumuah.days[f.key].kahf, 'L4: unmarking page 293 preserves hand-ticked Kahf');
      }
      /* H3 + M5: cross-midnight tracker debit + accurate Undo + duplicate timestamp exact match */
      A.S.tasbih.total = 40;
      A.S.tasbih.per = { subhanallah: 40 };
      A.S.tasbih.days = { '2026-11-01': 40 };
      A.S.tasbih.pd = { '2026-11-01': { subhanallah: 40 } };
      const tsNov2 = Date.parse('2026-11-02T08:00:00Z');
      A.S.tasbih.log = [{ t: tsNov2, id: 'subhanallah', n: 40 }];
      visit(e, '#/tracker');
      doc.querySelector('[data-a="trk-del-log"]').click();
      doc.querySelector('.sheet:not(.out) [data-ok]').click();
      ok(
        A.S.tasbih.total === 0 && !A.S.tasbih.days['2026-11-01'] && !A.S.tasbih.days['2026-11-02'],
        'H3: cross-midnight delete debits 1 Nov cleanly'
      );
      doc.querySelector('#toast [data-a="trk-undo"]').click();
      ok(
        A.S.tasbih.total === 40 && A.S.tasbih.days['2026-11-01'] === 40 && !A.S.tasbih.days['2026-11-02'],
        'H3: cross-midnight Undo restores 1 Nov without inventing 2 Nov counts'
      );
      /* M5: two entries with identical timestamp remove only the clicked row */
      A.S.tasbih.log = [
        { t: tsNov2, id: 'subhanallah', n: 7 },
        { t: tsNov2, id: 'subhanallah', n: 33 }
      ];
      A.S.tasbih.total = 40;
      A.S.tasbih.days = { '2026-11-02': 40 };
      A.S.tasbih.per = { subhanallah: 40 };
      A.S.tasbih.pd = { '2026-11-02': { subhanallah: 40 } };
      visit(e, '#/tracker');
      doc.querySelector('[data-a="trk-del-log"][data-n="33"]').click();
      doc.querySelector('.sheet:not(.out) [data-ok]').click();
      ok(
        A.S.tasbih.log.length === 1 && A.S.tasbih.log[0].n === 7,
        'M5: deleting 33 row with shared timestamp leaves 7 row intact'
      );
      /* M1: rd-log Undo restores button visibly on finish screen */
      visit(e, '#/r/salah/0/fajr');
      const items = A.items('salah');
      for (let i = 0; i < items.length; i++) A.setCnt(A.today(), 'salah:fajr', items[i].id, items[i].target || 1);
      const fakeBtn = doc.createElement('button');
      fakeBtn.dataset.d = A.today();
      fakeBtn.dataset.p = 'fajr';
      doc.body.appendChild(fakeBtn);
      A.acts['rd-log'](fakeBtn);
      ok(fakeBtn.hidden === true && !!(A.S.prayed[A.today()] || {}).fajr, 'M1: rd-log hides button and logs prayer');
      A.acts['rd-log-undo']();
      ok(fakeBtn.hidden === false && !(A.S.prayed[A.today()] || {}).fajr, 'M1: rd-log-undo shows button again');
      fakeBtn.remove();
      /* L1: tajwīd handlers after closing sheet do not throw */
      A.acts['tj-tab']({ dataset: { v: 'nun' } });
      A.acts['tj-go']({ dataset: { d: '1' } });
      A.acts['tj-word']({ dataset: { w: '0' } });
      ok(!e.errors.length, 'L1: closed tajwīd sheet handlers stay safe');
      e.w.close();
    }
    /* H2: daily tajwīd practice advances rules past box 2 (early practice does not reset rest timer) */
    {
      const words = (w) => w.eval(fs.readFileSync(path.join(WEB, 'js/quran-text.js'), 'utf8')),
        e = boot('2026-11-01T09:00:00Z', { ...settled }, words),
        A = e.w.A,
        doc = e.w.document,
        day = 86400000;
      let off = 0;
      const realNow = e.w.Date.now;
      e.w.Date.now = () => realNow() + off;
      const realPerf = e.w.performance.now.bind(e.w.performance);
      e.w.performance.now = () => realPerf() + off;
      visit(e, '#/quran/tajwid');
      A.acts['tj-quiz']({ dataset: { g: 'qalq' } });
      visit(e, '#/quran/tajwid/quiz');
      for (let d = 0; d < 12; d++) {
        off = d * day;
        A.acts['tj-again']();
        const U = A.tajwid.ui,
          q = U.question();
        if (q.opts) {
          const i = q.opts.findIndex((o) => o.ok);
          doc.querySelector('[data-a="tj-pick"][data-o="' + i + '"]').click();
        } else {
          const b = [...doc.querySelectorAll('button.tj-w')].find((x) => +x.dataset.w === q.m.w);
          b.click();
        }
      }
      ok(
        A.S.learn.tj.qalqalah && A.S.learn.tj.qalqalah.b >= 4,
        'H2: daily tajwīd practice advances box smoothly (' + JSON.stringify(A.S.learn.tj.qalqalah) + ')'
      );
      e.w.close();
    }
    /* Hold to see & Look/Memory switch: preserves in-progress count, Hide/Show button label updates */
    {
      const e = boot('2026-11-10T10:00:00Z', {
          ...settled,
          quran: {
            ...settled.quran,
            hz: {
              on: true,
              t: 1,
              way: 'up',
              size: 5,
              reps: 10,
              rest: [],
              last: '',
              rec: [],
              now: { set: [[18, 1, 2]], i: 0, c: 0, n: 10, t: 1 }
            }
          }
        }),
        A = e.w.A,
        doc = e.w.document;
      visit(e, '#/q/293/learn');
      A.acts['hz-count']();
      A.acts['hz-count']();
      A.acts['hz-count']();
      ok(A.S.quran.hz.now.c === 3 && A.S.quran.hz.now.i === 0, 'lesson look count is 3');
      /* switch Look -> Memory -> Look preserves in-progress count 3 */
      doc.querySelector('.hz-way button[data-i="1"]').click();
      ok(A.S.quran.hz.now.i === 1 && A.S.quran.hz.now.c === 0, 'switched to Memory stage');
      A.acts['hz-count']();
      A.acts['hz-count']();
      doc.querySelector('.hz-way button[data-i="0"]').click();
      ok(A.S.quran.hz.now.i === 0 && A.S.quran.hz.now.c === 3, 'returning to Look preserves 3 counts');
      doc.querySelector('.hz-way button[data-i="1"]').click();
      ok(A.S.quran.hz.now.i === 1 && A.S.quran.hz.now.c === 2, 'returning to Memory preserves 2 counts');
      /* keyboard peek toggle in Memory mode */
      A.quran.ui.lessonPeek();
      ok(doc.querySelector('.qr.hz').classList.contains('peek'), 'lessonPeek reveals hidden verse');
      A.quran.ui.lessonPeek();
      ok(!doc.querySelector('.qr.hz').classList.contains('peek'), 'lessonPeek toggles back off');
      /* normal reader Hide button switches label between Hide and Show */
      visit(e, '#/q/50');
      const hb = doc.querySelector('[data-a="q-hide"]');
      ok(/Hide/i.test(hb.textContent), 'reader hide button starts as Hide');
      A.acts['q-hide']();
      ok(/Show/i.test(hb.textContent), 'reader hide button changes to Show when hidden');
      A.acts['q-hide']();
      ok(/Hide/i.test(hb.textContent), 'reader hide button changes back to Hide when shown');
      e.w.close();
    }
    /* M4: sync merge respects unmarked pages, deleted sessions, custom phrases, prayers and saved items */
    {
      const eA = boot('2026-11-10T10:00:00Z', { ...settled }),
        eB = boot('2026-11-10T10:00:00Z', { ...settled });
      const A = eA.w.A,
        B = eB.w.A;
      /* Both start with identical pages 60-62, a tracker session, a custom phrase, Fajr prayed, and a saved dhikr */
      A.quran.log(60, 62, 'read');
      const ts = Date.parse('2026-11-10T09:00:00Z');
      A.S.tasbih.log = [{ t: ts, id: 'subhanallah', n: 33 }];
      A.S.tasbih.total = 33;
      A.S.tasbih.days['2026-11-10'] = 33;
      A.S.tasbih.per = { subhanallah: 33 };
      A.S.tasbih.pd = { '2026-11-10': { subhanallah: 33 } };
      A.S.tasbih.custom = [{ id: 'c1', ar: 'يا حي', tr: 'Ya Hayy', n: 33 }];
      A.S.prayed['2026-11-10'] = { fajr: ts };
      A.toggleSaved('morning', A.items('morning')[0].id);
      B.importJSON(A.exportJSON(), 'replace');
      /* Device A corrects all five */
      A.quran.unlog(60, 62);
      A.S.tasbih.log = [];
      A.S.tasbih.total = 0;
      A.S.tasbih.days = {};
      A.S.tasbih.per = {};
      A.S.tasbih.pd = {};
      A.S.tasbih.removedLog[ts + '|subhanallah|33'] = Date.now();
      A.S.tasbih.custom = [];
      A.S.tasbih.removedCustom.c1 = Date.now();
      delete A.S.prayed['2026-11-10'];
      A.markPrayedRemoved('2026-11-10', 'fajr', true);
      A.toggleSaved('morning', A.items('morning')[0].id);
      /* Sync in BOTH directions: A merges B, and B merges A */
      const snapB = B.exportJSON(),
        snapA = A.exportJSON();
      A.mergeSync(snapB);
      B.mergeSync(snapA);
      for (const [who, X] of [
        ['A<-B', A],
        ['B<-A', B]
      ]) {
        ok(!X.S.quran.days['2026-11-10'], 'M4 ' + who + ': unmarked pages stay unmarked after sync');
        ok(!X.S.tasbih.log.length && X.S.tasbih.total === 0, 'M4 ' + who + ': deleted session stays gone after sync');
        ok(!X.S.tasbih.custom.length, 'M4 ' + who + ': deleted custom phrase stays gone after sync');
        ok(!(X.S.prayed['2026-11-10'] || {}).fajr, 'M4 ' + who + ': unlogged prayer stays unlogged after sync');
        ok(!X.S.saved.length, 'M4 ' + who + ': unsaved dhikr stays unsaved after sync');
      }
      eA.w.close();
      eB.w.close();
    }
    /* Minimal memorisation top bar, contextual cue, animated How-To tours, Tajwīd-only Arabic mode, Share Arabic toggle */
    {
      const words = (w) => w.eval(fs.readFileSync(path.join(WEB, 'js/quran-text.js'), 'utf8')),
        e = boot(
          '2026-11-10T10:00:00Z',
          {
            ...settled,
            quran: {
              ...settled.quran,
              hz: {
                on: true,
                t: 1,
                way: 'up',
                size: 5,
                reps: 10,
                rest: [],
                last: '',
                rec: [],
                now: { set: [[18, 1, 2]], i: 0, c: 0, n: 10, t: 1 }
              }
            }
          },
          words
        ),
        A = e.w.A,
        doc = e.w.document;
      /* 1. Minimal memorisation top bar & animated tours */
      visit(e, '#/q/293/learn');
      ok(!doc.querySelector('.qr.hz .qr-ttl'), 'memorisation header hides redundant sūrah/verse/page pill');
      ok(
        !!doc.querySelector('.qr.hz .qr-top [data-a="q-close"]') &&
          !!doc.querySelector('.qr.hz .qr-top [data-a="hz-help"]'),
        'memorisation header keeps only close and how-to buttons'
      );
      ok(!!doc.querySelector('.qr.hz .sr #qrT') && !!doc.querySelector('.qr.hz .sr #qrS'), 'sr headings preserved');
      ok(
        /Read from the page/i.test(doc.querySelector('.hz-cue').textContent),
        'contextual cue shows Look instruction at start'
      );
      doc.querySelector('[data-a="hz-help"]').click();
      ok(!!doc.querySelector('.sheet.qtour-sh'), 'lesson how-to walkthrough opens');
      ok(doc.querySelectorAll('.qtour .qt-sl').length === 4, 'lesson walkthrough has 4 animated slides');
      doc.querySelector('.qt-next').click();
      ok(doc.querySelectorAll('.qt-sl')[1].classList.contains('on'), 'walkthrough advances to slide 2');
      doc.querySelector('[data-qt-mode="reader"]').click();
      ok(doc.querySelectorAll('.qtour .qt-sl').length === 3, 'switching to Muṣḥaf guide shows 3 animated slides');
      A.closeSheets();
      visit(e, '#/quran');
      ok(!!doc.querySelector('[data-a="q-help"]'), 'Qurʾān home exposes how-to trigger');
      doc.querySelector('[data-a="q-help"]').click();
      ok(doc.querySelectorAll('.sheet:not(.out) .qtour .qt-sl').length === 3, 'q-help opens Muṣḥaf 3-slide guide');
      A.closeSheets();
      /* 2. Tajwīd-only Arabic mode toggle (page, rule sheet, verse sheet, mid-quiz) */
      visit(e, '#/quran/tajwid');
      ok(doc.querySelector('.tj-scope').dir === 'ltr' && A.S.prefs.lang === 'en', 'Tajwīd starts in English');
      doc.querySelector('[data-a="tj-lang"][data-v="ar"]').click();
      ok(A.S.prefs.lang === 'en', 'Tajwīd Arabic toggle never changes global app language');
      ok(
        doc.querySelector('.tj-scope').dir === 'rtl' && /التجويد/.test(doc.querySelector('header.top h1').textContent),
        'Tajwīd page renders in Arabic RTL'
      );
      /* Rule sheet inherits Tajwīd Arabic mode and toggles cleanly in place */
      doc.querySelector('[data-a="tj-rule"]').click();
      const rSh = doc.querySelector('.sheet.tj-sheet');
      ok(rSh && rSh.dir === 'rtl', 'Tajwīd rule sheet opens in Arabic RTL');
      rSh.querySelector('[data-a="tj-lang"][data-v="en"]').click();
      ok(rSh.dir === 'ltr' && doc.querySelector('.tj-scope').dir === 'ltr', 'toggling EN inside sheet updates both');
      rSh.querySelector('[data-a="tj-lang"][data-v="ar"]').click();
      ok(rSh.dir === 'rtl', 'toggling Arabic back inside rule sheet works');
      /* Share from Arabic Tajwīd rule defaults to Arabic card & text while app stays English */
      let shared = '';
      A.N.share = (t) => (shared = t);
      rSh.querySelector('[data-a="tj-share"]').click();
      const sSh = doc.querySelector('.sheet.pic:not(.out)');
      const langBtn = sSh && sSh.querySelector('[data-sh="lang"]');
      ok(
        langBtn && langBtn.classList.contains('on'),
        'share sheet from Arabic Tajwīd starts with Arabic toggle active'
      );
      ok(!sSh.querySelector('[data-sh="ar"]'), 'Copy Arabic button replaced by language toggle');
      sSh.querySelector('[data-sh="txt"]').click();
      ok(
        /التجويد الميسر/.test(shared) && /تطبيق أذكار/.test(shared),
        'shared Tajwīd text is Arabic while app is English'
      );
      A.closeSheets();
      /* Leaving Tajwīd keeps the rest of the app strictly English */
      visit(e, '#/quran');
      ok(
        A.S.prefs.lang === 'en' && /Qurʾān/.test(doc.querySelector('header.top h1').textContent),
        'rest of app stays English'
      );
      /* 3. Share menu Arabic toggle on regular Adhkār card while in English mode */
      const it = A.items('morning')[0],
        col = A.col('morning');
      A.openShare(it, col);
      const aSh = doc.querySelector('.sheet.pic:not(.out)');
      const aLang = aSh.querySelector('[data-sh="lang"]');
      ok(
        aLang && !aLang.classList.contains('on') && !!aLang.querySelector('svg'),
        'English share sheet shows sleek vector Arabic toggle'
      );
      aLang.click();
      ok(
        aLang.classList.contains('on') && A.S.prefs.lang === 'en',
        'toggling عربي activates Arabic share without changing app language'
      );
      shared = '';
      aSh.querySelector('[data-sh="txt"]').click();
      ok(/تطبيق أذكار/.test(shared) && !/Get the Adhkār/.test(shared), 'toggled Adhkār share text outputs Arabic');
      A.closeSheets();
      /* 4. Opus #5 & #6: auto-advance preserves kept Memory count; skipping to verse 2 never marks verse 1 done */
      A.S.quran.hz.now = { set: [[18, 1, 2]], i: 0, c: 0, n: 10, t: 1 };
      visit(e, '#/q/293/learn');
      doc.querySelector('.hz-way button[data-i="1"]').click();
      A.acts['hz-count']();
      A.acts['hz-count']();
      doc.querySelector('.hz-way button[data-i="0"]').click();
      for (let k = 0; k < 10; k++) A.acts['hz-count']();
      ok(
        A.S.quran.hz.now.i === 1 && A.S.quran.hz.now.c === 2,
        'Opus #5: auto-advancing Look -> Memory preserves kept 2 Memory counts'
      );
      doc.querySelectorAll('.hz-seg button')[1].click();
      ok(
        !doc.querySelectorAll('.hz-seg button')[0].classList.contains('done'),
        'Opus #6: jumping to verse 2 does not mark unfinished verse 1 as done'
      );
      /* 5. Opus #4: normal logging never bloats quran.dayStamp */
      A.S.quran.dayStamp = {};
      A.S.quran.removedDays = {};
      A.quran.log(1, 20, 'read', '2026-11-11');
      ok(
        Object.keys(A.S.quran.dayStamp).length === 0,
        'Opus #4: logging without prior removals adds zero dayStamp keys'
      );
      /* 6. Opus #2 (L4): hand-ticked Friday Kahf survives reading all 12 pages and unmarking one */
      const fri = boot('2026-11-13T10:00:00Z', { ...settled }),
        FA = fri.w.A;
      const fNow = FA.jumuah();
      FA.S.jumuah.days[fNow.key] = { kahf: Date.now() - 5000 };
      FA.quran.log(293, 304, 'read');
      FA.quran.unlog(293, 293);
      ok(
        !!(FA.S.jumuah.days[fNow.key] && FA.S.jumuah.days[fNow.key].kahf),
        'Opus #2: hand-ticked Friday Kahf survives full-sūrah read + single-page unmark'
      );
      fri.w.close();
      /* 7. Opus #3 (H3 legacy): legacy cross-midnight session never steals another phrase on day 2 */
      const leg = boot('2026-11-02T01:00:00Z', { ...settled }),
        LA = leg.w.A,
        ldoc = leg.w.document;
      const lts = Date.parse('2026-11-02T00:20:00Z');
      LA.S.tasbih.total = 150;
      LA.S.tasbih.days = { '2026-11-01': 100, '2026-11-02': 50 };
      LA.S.tasbih.per = { subhanallah: 100, alhamdulillah: 50 };
      LA.S.tasbih.pd = { '2026-11-01': { subhanallah: 100 }, '2026-11-02': { alhamdulillah: 50 } };
      LA.S.tasbih.log = [{ t: lts, id: 'subhanallah', n: 100 }];
      visit(leg, '#/tracker');
      ldoc.querySelector('[data-a="trk-del-log"]').click();
      ldoc.querySelector('.sheet:not(.out) .btn.warn, .sheet:not(.out) .btn.pri').click();
      ok(
        LA.S.tasbih.days['2026-11-02'] === 50 && !LA.S.tasbih.days['2026-11-01'],
        'Opus #3: legacy cross-midnight delete debits Nov 1 and spares Nov 2 other phrase'
      );
      leg.w.close();
      /* 8. Polish 1: S.learn.tjLang persists Tajwīd-only Arabic choice */
      ok(
        A.S.learn.tjLang === 'ar' && A.S.prefs.lang === 'en',
        'Polish 1: Tajwīd Arabic choice persisted in S.learn.tjLang'
      );
      /* 9. Opus #1: Estate/Waṣiyyah share card respects the Arabic share toggle (title + text + heirs) */
      {
        const wRec = Object.assign(A.will.blank(), {
          sex: 'm',
          fam: { wife: 1, son: 2, daughter: 1 },
          sch: 'hanafi'
        });
        e.w.localStorage.setItem('adhkar.wasiyyah.v1', JSON.stringify(wRec));
        visit(e, '#/wasiyyah/family');
        const wShare = (arabic) => {
          A.acts['ws-share']();
          const sh = doc.querySelector('.sheet:not(.out)');
          if (arabic) sh.querySelector('[data-sh="lang"]').click();
          shared = '';
          sh.querySelector('[data-sh="txt"]').click();
          return shared;
        };
        const wEnTxt = wShare(false),
          wArTxt = wShare(true);
        ok(
          /^If it were today/.test(wEnTxt) &&
            /Wife/.test(wEnTxt) &&
            /^لو كان اليوم/.test(wArTxt) &&
            /الزوجة/.test(wArTxt) &&
            !/[A-Za-z]{3}/.test(wArTxt.replace(/https?:\S+/g, '')) &&
            A.S.prefs.lang === 'en',
          'an estate is shared whole in either language: ' + wEnTxt + ' | ' + wArTxt
        );
        A.closeSheets();
      }
      ok(
        !e.errors.length,
        'no errors across memorisation UI, walkthroughs, Tajwīd Arabic toggle and Share Arabic toggle'
      );
      e.w.close();
    }
  }
  console.log('smoke: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
}, 50);
