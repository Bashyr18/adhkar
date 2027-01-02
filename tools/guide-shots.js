/* Every screenshot in the guide and the README, from the app itself with a month of sample use.
     node tools/guide-shots.js                   the pictures the guide, the README and the store cards use (USED, below)
     node tools/guide-shots.js group ...         every picture of those groups (the earlier films in tools/promo use some)
   Groups run side by side, GS_JOBS at a time (6). Each group is one run of headless Edge (tools/cdp.js) with its own theme, language and, for Friday and Ramaḍān,
   a clock set to such a day, so those modes appear exactly as they do on that day. Phone screens are 360 x 746 at
   2x (saved 720 x 1491), desktop screens 1600 x 1000. Output: docs/guide/shots/<group>/<name>.webp.
   GS_4K=1 takes the same screens for adverts and films: phones at 2160 x 4476, desktops at 3840 x 2400, into
   dist/stills-4k/<group>/<name>.webp. GS_WEB=<folder> then names a copy of web/ holding larger pictures. */
const { execFileSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const HI = !!process.env.GS_4K;
const SHOTS = HI ? path.join(ROOT, 'dist', 'stills-4k') : path.join(ROOT, 'docs', 'guide', 'shots');
/* the pages come from a server of this script's own (tools/serve.js says why) */
const PORT = 5190,
  ORIGIN = process.env.GS_ORIGIN || 'http://localhost:' + PORT + '/index.html';

/* name, route, and an optional step to run once the page is there */
const PHONE = {
  today: '#/',
  adhkar: '#/adhkar',
  quran: '#/quran',
  /* the page alone, its bars put away: a short phone would hide the last lines behind them */
  qpage: '#/q/604|.q-pg',
  qknown: '#/quran/known',
  qlearn: '#/q/590/learn',
  qprog: '#/quran/hifz',
  tajwid: '#/quran/tajwid',
  tjverse: 'tajwid:113:2',
  qlead: '#/quran/lead',
  collection: '#/c/morning',
  reader: '#/r/morning/0',
  search: '#/search',
  saved: '#/saved',
  counting: '#/counting',
  tracker: '#/tracker',
  insights: '#/insights',
  salah: '#/salah',
  travel: 'travel',
  qibla: '#/qibla',
  month: '#/month',
  night: '#/night',
  duha: '#/duha',
  qada: '#/qada',
  location: '#/location',
  learn: '#/learn',
  'learn-fajr': '#/learn/fajr',
  wudu: '#/purity/wudu/3',
  ghusl: '#/purity/ghusl',
  quiz: '#/learn/quiz',
  journal: '#/journal',
  notebook: 'notebook',
  answered: '#/answered',
  answers: '#/answers/wudu',
  answer: '#/answers/wudu/camel-meat',
  deeds: '#/deeds',
  modesty: '#/modesty',
  profile: '#/profile',
  calendar: '#/calendar',
  ramadan: '#/ramadan',
  'plan-fast': '#/calendar',
  print: '#/print',
  's-appearance': '#/settings/appearance',
  's-reading': '#/settings/reading',
  's-prayer': '#/settings/prayer',
  's-reminders': '#/settings/notifications',
  's-data': '#/settings/data',
  settings: '#/settings/appearance',
  'print-times': '#/print|[data-w="times"]',
  family: 'estate:family',
  shares: 'estate:shares'
};
/* Ramaḍān and Friday: the screens that change with them */
const RAMADAN = {
  today: '#/',
  adhkar: '#/adhkar',
  salah: '#/salah',
  tracker: '#/tracker',
  month: '#/ramadan',
  taraweeh: '#/quran/tarawih',
  fasts: '#/ramadan',
  nights: '#/ramadan'
};
const FRIDAY = { today: '#/', jumuah: '#/jumuah', kahf: '#/q/293' };
/* the real weather on Today (over London, where it can snow), the voice at each reminder, and every page in one place.
   These pages show what only an installed app can do, so a stand-in for the phone answers them. */
const NEW = {
  rain: 'wx:63',
  snow: 'wx:73',
  voice: '#/settings/recite',
  explore: '#/explore',
  cities: '#/cities'
};
/* the theme sheet, opened from Today's palette button */
const SHEET = { 'theme-sheet': '#/profile|[data-a="theme"]', masjids: 'masjids' };
/* what is published: the default run takes these and no others */
const USED = {
  dark: 'quran,qpage,qknown,qlearn,qprog,tajwid,tjverse,qlead,today,reader,salah,qibla,answered,answers,answer,notebook,tracker,collection,learn-fajr,wudu,family,shares',
  light:
    'quran,qpage,qknown,qlearn,qprog,tajwid,tjverse,qlead,today,reader,salah,qibla,answered,answers,answer,notebook,tracker,collection,family,shares',
  ar: 'quran,qpage,qknown,qlearn,qprog,tajwid,tjverse,qlead,today,reader,salah,qibla,answered,answers,answer,notebook,tracker,family,shares',
  'ar-light':
    'quran,qpage,qknown,qlearn,qprog,tajwid,tjverse,qlead,today,reader,salah,qibla,answered,answers,answer,notebook,tracker,family,shares',
  new: 'rain,snow,voice',
  island: 'island',
  'island-light': 'island',
  'island-ar': 'island',
  'island-ar-light': 'island',
  'island-friday': 'island',
  handsfree: 'handsfree',
  'handsfree-light': 'handsfree',
  'handsfree-ar': 'handsfree',
  'handsfree-ar-light': 'handsfree',
  friday: 'today',
  'friday-light': 'today,kahf',
  'friday-ar': 'today',
  'friday-ar-light': 'today,kahf',
  ramadan: 'today,taraweeh,fasts,nights',
  'ramadan-light': 'today,taraweeh',
  'ramadan-ar': 'today,taraweeh',
  'ramadan-ar-light': 'today,taraweeh',
  'ramadan-eid': 'month',
  desk: 'today,quran,tracker,reader,print',
  'desk-light': 'today',
  'desk-ar': 'today',
  'desk-ar-light': 'today'
};
/* the adverts' screens */
const AD = {
    today: '#/',
    quran: '#/quran',
    qpage: '#/q/604|.q-pg',
    qfind: 'find',
    reader: '#/r/evening/0',
    salah: '#/salah',
    'learn-fajr': '#/learn/fajr',
    wudu: '#/purity/wudu/3',
    ghusl: '#/purity/ghusl/1',
    wallpapers: '#/wallpapers'
  },
  HER = {
    women: '#/women',
    'women-salah': '#/women/salah',
    'women-purity': '#/women/purity',
    'women-ramadan': '#/women/ramadan'
  },
  MONTH = { 'ramadan-today': '#/', ramadan: '#/ramadan', fasts: '#/ramadan', taraweeh: '#/ramadan' },
  WIDE = { today: '#/' },
  /* and what the pictures on Google Play add to them (tools/social.js, SET=play) */
  MORE = {
    dark: { qibla: '#/qibla', family: 'estate:family', shares: 'estate:shares' },
    light: {
      answer: '#/answers/fast/eating-forgetfully',
      qibla: '#/qibla',
      handsfree: 'handsfree',
      family: 'estate:family',
      shares: 'estate:shares'
    },
    tab: { salah: '#/salah', wallpapers: '#/wallpapers', shares: 'estate:shares' },
    tabLight: {
      quran: '#/q/603|.q-pg',
      reader: '#/r/morning/0',
      answers: '#/answers/prayer'
    },
    tabMonth: { ramadan: '#/ramadan' },
    fold: { today: '#/', salah: '#/salah', shares: 'estate:shares' },
    foldLight: {
      quran: '#/q/604|.q-pg',
      learn: '#/learn/fajr',
      answers: '#/answers/prayer'
    }
  },
  EVE = '2027-01-20T18:24:00',
  IFTAR = '2027-02-18T19:02:00';
/* an ordinary Wednesday morning, whatever day the pictures are taken */
const DAY = '2027-01-20T10:10:00';
const GROUPS = {
  /* the adverts (tools/social.js): the film's evening in Fez, the person without a name, into dist/stills-4k/ad */
  ad: { theme: 'dark', ad: true, at: EVE, dir: 'ad', shots: AD },
  'ad-ar': { theme: 'dark', ar: true, ad: true, at: EVE, dir: 'ad', suffix: '-ar', shots: AD },
  'ad-light': { theme: 'light', ad: true, at: '2027-01-20T10:10:00', dir: 'ad', suffix: '-light', shots: AD },
  'ad-ar-light': {
    theme: 'light',
    ar: true,
    ad: true,
    at: '2027-01-20T10:10:00',
    dir: 'ad',
    suffix: '-ar-light',
    shots: AD
  },
  'ad-her': { theme: 'light', ad: true, her: true, at: EVE, dir: 'ad', shots: HER },
  'ad-her-ar': { theme: 'light', ar: true, ad: true, her: true, at: EVE, dir: 'ad', suffix: '-ar', shots: HER },
  'ad-ramadan': { theme: 'dark', ad: true, at: IFTAR, month: true, dir: 'ad', shots: MONTH },
  'ad-ramadan-ar': {
    theme: 'dark',
    ar: true,
    ad: true,
    at: IFTAR,
    month: true,
    dir: 'ad',
    suffix: '-ar',
    shots: MONTH
  },
  'ad-tab': { theme: 'dark', ad: true, play: [1280, 800, 1.5], at: EVE, dir: 'ad', suffix: '-tab', shots: WIDE },
  'ad-tab-ar': {
    theme: 'dark',
    ar: true,
    ad: true,
    play: [1280, 800, 1.5],
    at: EVE,
    dir: 'ad',
    suffix: '-tab-ar',
    shots: WIDE
  },
  'ad-desk': { theme: 'dark', ad: true, desk: true, at: EVE, dir: 'ad', suffix: '-desk', shots: WIDE },
  'ad-desk-ar': { theme: 'dark', ar: true, ad: true, desk: true, at: EVE, dir: 'ad', suffix: '-desk-ar', shots: WIDE },
  ...Object.fromEntries(
    [false, true].flatMap((ar) => {
      const s = ar ? '-ar' : '',
        dark = { theme: 'dark', ar, ad: true, at: EVE, dir: 'ad' },
        light = { theme: 'light', ar, ad: true, at: '2027-01-20T10:10:00', dir: 'ad' },
        TAB = [1280, 800, 1.5],
        FOLD = [860, 820, 2];
      return [
        ['more', { ...dark, suffix: s, shots: MORE.dark }],
        ['more-light', { ...light, suffix: s + '-light', shots: MORE.light }],
        ['island', { ...dark, touch: true, suffix: s, shots: { island: 'island' } }],
        ['tab-more', { ...dark, play: TAB, suffix: '-tab' + s, shots: MORE.tab }],
        ['tab-light', { ...light, play: TAB, suffix: '-tab' + s, shots: MORE.tabLight }],
        ['tab-month', { ...dark, play: TAB, at: IFTAR, month: true, suffix: '-tab' + s, shots: MORE.tabMonth }],
        ['fold', { ...dark, play: FOLD, suffix: '-fold' + s, shots: MORE.fold }],
        ['fold-light', { ...light, play: FOLD, suffix: '-fold' + s, shots: MORE.foldLight }]
      ].map(([k, g]) => ['ad-' + k + s, g]);
    })
  ),
  /* the app's own sky at dusk, with nothing over it: the guide opens on it */
  scene: {
    theme: 'dark',
    scene: true,
    /* the window, and what of it is kept */
    shots: { wide: [[1200, 675, 2]], tall: [[1200, 980, 2.5], { x: 660, y: 0, width: 452, height: 980, scale: 1 }] }
  },
  /* every screen in all four: the guide's Day / Night and English / العربية switches change every picture */
  dark: { theme: 'dark', at: DAY, shots: Object.keys(PHONE) },
  light: { theme: 'light', at: DAY, shots: Object.keys(PHONE) },
  ar: { theme: 'dark', ar: true, at: DAY, shots: Object.keys(PHONE) },
  'ar-light': { theme: 'light', ar: true, at: DAY, shots: Object.keys(PHONE) },
  extra: { theme: 'dark', shots: SHEET },
  'extra-light': { theme: 'light', dir: 'extra', suffix: '-light', shots: SHEET },
  'extra-ar': { theme: 'dark', ar: true, dir: 'extra', suffix: '-ar', shots: SHEET },
  new: { theme: 'dark', phone: true, at: '2026-12-19T13:10:00', dir: 'extra', shots: NEW },
  'new-light': {
    theme: 'light',
    phone: true,
    at: '2026-12-19T13:10:00',
    dir: 'extra',
    suffix: '-light',
    shots: NEW
  },
  'new-ar': {
    theme: 'dark',
    ar: true,
    phone: true,
    at: '2026-12-19T13:10:00',
    dir: 'extra',
    suffix: '-ar',
    shots: NEW
  },
  /* the dhikr island on a phone, part way through a set; and dressed for Friday */
  island: { theme: 'dark', touch: true, dir: 'extra', shots: { island: 'island' } },
  'island-light': { theme: 'light', touch: true, dir: 'extra', suffix: '-light', shots: { island: 'island' } },
  'island-ar': { theme: 'dark', ar: true, touch: true, dir: 'extra', suffix: '-ar', shots: { island: 'island' } },
  'island-ar-light': {
    theme: 'light',
    ar: true,
    touch: true,
    dir: 'extra',
    suffix: '-ar-light',
    shots: { island: 'island' }
  },
  'island-friday': {
    theme: 'dark',
    touch: true,
    at: '2026-11-20T09:30:00',
    dir: 'extra',
    suffix: '-friday',
    shots: { island: 'island' }
  },
  /* Friday's last hour, counting down on Today, its two hours of response on the sky */
  'friday-hour': {
    theme: 'dark',
    at: '2026-11-20T17:50:00',
    dir: 'friday',
    shots: { hour: '#/|[data-a="answer-dismiss"]' }
  },
  /* a Friday morning, and the first days of Ramaḍān 1448 */
  friday: { theme: 'dark', at: '2026-11-20T09:30:00', shots: FRIDAY },
  'friday-light': { theme: 'light', at: '2026-11-20T09:30:00', dir: 'friday', suffix: '-light', shots: FRIDAY },
  'friday-ar': { theme: 'dark', ar: true, at: '2026-11-20T09:30:00', dir: 'friday', suffix: '-ar', shots: FRIDAY },
  'friday-ar-light': {
    theme: 'light',
    ar: true,
    at: '2026-11-20T09:30:00',
    dir: 'friday',
    suffix: '-ar-light',
    shots: FRIDAY
  },
  'ramadan-light': {
    theme: 'light',
    at: '2027-02-18T15:20:00',
    month: true,
    dir: 'ramadan',
    suffix: '-light',
    shots: RAMADAN
  },
  'ramadan-ar': {
    theme: 'dark',
    ar: true,
    at: '2027-02-18T15:20:00',
    month: true,
    dir: 'ramadan',
    suffix: '-ar',
    shots: RAMADAN
  },
  'ramadan-ar-light': {
    theme: 'light',
    ar: true,
    at: '2027-02-18T15:20:00',
    month: true,
    dir: 'ramadan',
    suffix: '-ar-light',
    shots: RAMADAN
  },
  /* the promo films' own screens (tools/promo): the reader with its recitation, al-Kahf with its translation,
     and the Ramaḍān page from top to foot, which the general film scrolls through */
  'promo-extra': {
    theme: 'dark',
    dir: 'extra',
    shots: { 'reader-audio': '#/r/morning/1', 'notebook-checked': 'notebook-checked' }
  },
  /* a hands-free session in the reader, and Ramaḍān's last ten nights and ʿĪd */
  handsfree: { theme: 'dark', dir: 'extra', shots: { handsfree: 'handsfree' } },
  'handsfree-light': { theme: 'light', dir: 'extra', suffix: '-light', shots: { handsfree: 'handsfree' } },
  'handsfree-ar': { theme: 'dark', ar: true, dir: 'extra', suffix: '-ar', shots: { handsfree: 'handsfree' } },
  'handsfree-ar-light': {
    theme: 'light',
    ar: true,
    dir: 'extra',
    suffix: '-ar-light',
    shots: { handsfree: 'handsfree' }
  },
  'ramadan-ten': {
    theme: 'dark',
    at: '2027-03-01T21:00:00',
    dir: 'ramadan',
    suffix: '-ten',
    month: true,
    shots: { today: '#/', month: '#/ramadan' }
  },
  'ramadan-eid': {
    theme: 'light',
    at: '2027-03-09T07:00:00',
    dir: 'ramadan',
    suffix: '-eid',
    month: true,
    shots: { today: '#/', month: '#/ramadan' }
  },
  'promo-friday': {
    theme: 'dark',
    at: '2026-11-20T09:30:00',
    dir: 'friday',
    shots: { 'kahf-tr': '#/q/293' }
  },
  'promo-ramadan': {
    theme: 'dark',
    at: '2027-02-18T15:20:00',
    dir: 'ramadan',
    month: true,
    full: ['month-full'],
    shots: { 'month-full': '#/ramadan' }
  },
  ramadan: {
    theme: 'dark',
    at: '2027-02-18T15:20:00',
    month: true,
    shots: RAMADAN
  },
  'ramadan-desktop': {
    theme: 'dark',
    desk: true,
    at: '2027-02-18T15:20:00',
    month: true,
    shots: { month: '#/ramadan' }
  },
  desk: {
    theme: 'dark',
    at: DAY,
    desk: true,
    shots: {
      today: '#/',
      adhkar: '#/adhkar',
      quran: '#/q/603',
      reader: '#/r/morning/0',
      tracker: '#/tracker',
      insights: '#/insights',
      salah: '#/salah',
      answered: '#/answered',
      learn: '#/learn/fajr',
      journal: '#/journal',
      notebook: 'notebook',
      profile: '#/profile',
      calendar: '#/calendar',
      print: 'rail:Print and PDF',
      pc: 'rail:This computer',
      palette: 'pal'
    }
  },
  'desk-light': {
    theme: 'light',
    at: DAY,
    desk: true,
    dir: 'desk',
    suffix: '-light',
    shots: { today: '#/', tracker: '#/tracker', salah: '#/salah', notebook: 'notebook' }
  },
  'desk-ar': {
    theme: 'dark',
    at: DAY,
    ar: true,
    desk: true,
    dir: 'desk',
    suffix: '-ar',
    shots: { today: '#/', tracker: '#/tracker', notebook: 'notebook' }
  },
  'desk-ar-light': {
    theme: 'light',
    at: DAY,
    ar: true,
    desk: true,
    dir: 'desk',
    suffix: '-ar-light',
    shots: { today: '#/' }
  },
  /* Google Play's tablet and foldable cards (tools/play_shots.js): the Android tablet layout, as a tablet or an
     opened foldable shows it (no ?desk, so none of the computer's parts), into build/play-raw */
  'play-tab-light': {
    theme: 'light',
    play: [1280, 800, 1.5],
    dir: 'tab',
    suffix: '-light',
    shots: { today: '#/', reader: '#/r/morning/0' }
  },
  'play-tab': {
    theme: 'dark',
    play: [1280, 800, 1.5],
    dir: 'tab',
    shots: { quran: '#/q/603', answered: '#/answered', salah: '#/salah' }
  },
  'play-tab-ar': { theme: 'dark', ar: true, play: [1280, 800, 1.5], dir: 'tab', suffix: '-ar', shots: { today: '#/' } },
  'play-tab-ramadan': {
    theme: 'dark',
    play: [1280, 800, 1.5],
    at: '2027-02-18T15:20:00',
    month: true,
    dir: 'tab',
    suffix: '-ramadan',
    shots: { month: '#/ramadan' }
  },
  'play-fold': { theme: 'dark', play: [860, 820, 2], dir: 'fold', shots: { today: '#/', quran: '#/q/604|.q-pg' } },
  'play-fold-light': {
    theme: 'light',
    play: [860, 820, 2],
    dir: 'fold',
    suffix: '-light',
    shots: { answered: '#/answered', learn: '#/learn/fajr' }
  },
  'play-fold-ar': {
    theme: 'dark',
    ar: true,
    play: [860, 820, 2],
    dir: 'fold',
    suffix: '-ar',
    shots: { salah: '#/salah' }
  }
};

/* how many verses each sūrah from 86 to 114 has */
const SURA = [17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];

/* a month of steady use, so every screen has something true to show */
function sample(now, g) {
  const iso = (d) =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const done = {},
    prayed = {},
    days = {},
    P = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  let total = 0,
    r = 11;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 1; i <= 34; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(6, 10, 0, 0);
    const k = iso(d),
      at = d.getTime();
    if (rnd() < 0.93) done[k + '|morning'] = at;
    if (rnd() < 0.82) done[k + '|evening'] = at + 11 * 3600e3;
    if (rnd() < 0.6) done[k + '|sleep'] = at + 16 * 3600e3;
    prayed[k] = {};
    P.forEach((p, j) => {
      if (rnd() < 0.95) {
        prayed[k][p] = 1;
        if (rnd() < 0.7) done[k + '|salah-' + p] = at + j * 3 * 3600e3;
      }
    });
    const n = Math.round(60 + rnd() * 240 + (i % 7 === 2 ? 120 : 0));
    days[k] = n;
    total += n;
  }
  const t = iso(new Date(now));
  prayed[t] = { fajr: 1 };
  const shiftDay = (n) => {
    const d = new Date(now);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  /* sample Qurʾān state: a 30-day khatm in progress, Juzʾ 30 memorised with a few pages due for review, and tarāwīḥ */
  const qRead = {},
    qDays = {},
    qHifz = {};
  for (let i = 10; i >= 1; i--) {
    const dk = shiftDay(-i),
      p0 = (10 - i) * 20 + 1,
      arr = [];
    for (let p = p0; p < p0 + 20; p++) {
      qRead[p] = dk;
      arr.push(p);
    }
    qDays[dk] = arr;
  }
  qDays[t] = [201, 202, 203, 204];
  qDays[t].forEach((p) => (qRead[p] = t));
  for (let p = 591; p <= 604; p++) qHifz[p] = p <= 595 ? [2, shiftDay(-2), 1] : [3, shiftDay(-4), 14];
  /* Juzʾ 30 being memorised, a short sūrah a day from the end of it, and the next one begun */
  const learnt = {},
    said = {},
    LAST = 86;
  for (let s = 114; s >= LAST; s--) {
    const k = shiftDay(-Math.round(((s - LAST + 1) * 41) / 29));
    (learnt[k] = learnt[k] || []).push(s + ':1-' + SURA[s - LAST]);
    said[k] = 60 + ((s * 37) % 50);
  }
  const hz = {
    on: true,
    t: 1,
    way: 'j30',
    size: 5,
    reps: 10,
    rest: [5],
    last: shiftDay(-1),
    from: shiftDay(-41),
    goal: shiftDay(30),
    sum: 340,
    done: learnt,
    said,
    rec: [],
    now: { set: [[85, 1, 9]], i: 2, c: 4, n: 10, t: 9e15 }
  };
  const quran = {
    hz,
    at: { p: 582, t: now - 3600e3 },
    days: qDays,
    khatm: { on: true, start: shiftDay(-10), end: shiftDay(19), from: 1, by: 'prayer', read: qRead, past: [] },
    hifz: qHifz,
    /* marked in this version: a page shared by two sūrahs is known to be known whole */
    pageStamp: Object.fromEntries(Object.keys(qHifz).map((p) => [p, now - 2 * 864e5])),
    marks: [
      { s: 2, a: 255, t: now - 5 * 864e5 },
      { s: 18, a: 10, t: now - 2 * 864e5 },
      { s: 112, a: 1, t: now - 864e5 }
    ],
    led: {},
    lead: { len: 'usual', plan: {} },
    tw: { way: 'lead', rak: 8, part: 0, end: 0, to: {} },
    rem: { khatm: 'fajr', tw: 'dhuhr', hifz: 'asr' },
    home: '',
    /* full-light mushaf pages in every shoot (day and night mode alike), never dimmed */
    night: 'off',
    till: 'on',
    set: 1,
    hint: 1
  };
  /* the sample Ramaḍān (1448, from 8 February 2027): every day so far kept but the fourth, tarāwīḥ on all nights but
     one, and a juzʾ a day */
  const extra = { quran };
  if (g.month) {
    const first = new Date(2027, 1, 8, 12).getTime(),
      day = Math.round((new Date(now).setHours(12, 0, 0, 0) - first) / 864e5) + 1,
      on = (n) => iso(new Date(first + (n - 1) * 864e5));
    const fasts = {},
      skip = {},
      taraweeh = {},
      juz = {};
    for (let n = 1; n <= 29 && n < (new Date(now).getHours() > 18 ? day + 1 : day); n++) {
      if (n === 4) skip[on(n)] = 1;
      else fasts[on(n)] = 'ramadan';
    }
    for (let n = 0; n < 29 && n < day - 1; n++) if (n !== 5) taraweeh[on(n)] = n % 3 ? 8 : 20;
    for (let j = 1; j <= Math.min(30, day); j++) juz[j] = 1;
    const twTo = {};
    for (let n = 1; n < day && n <= 29; n++) twTo[on(n - 1)] = Math.min(240, n * 8);
    quran.tw.to = twTo;
    extra.fasts = fasts;
    extra.ramadan = { skip, taraweeh, khatm: { juz, done: 0 } };
  }
  if (g.phone) {
    extra.cities = [
      {
        name: 'Makkah',
        country: 'Saudi Arabia',
        ar: 'مكة المكرمة',
        cc: 'SA',
        tz: 'Asia/Riyadh',
        lat: 21.42,
        lng: 39.83
      },
      { name: 'Lagos', country: 'Nigeria', ar: 'لاغوس', cc: 'NG', tz: 'Africa/Lagos', lat: 6.45, lng: 3.39 }
    ];
    extra.notif = {
      enabled: true,
      morning: { on: true, after: 20, from: 'fajr' },
      evening: { on: true, after: 30, from: 'asr' }
    };
  }
  /* tajwīd partly learnt: rule, its box, when it was last asked */
  const tj = Object.fromEntries(
    ['izhar', 'idghamGhunnah', 'iqlab', 'ikhfa', 'ghunnah', 'muttasil', 'arid'].map((r, i) => [
      r,
      { x: i % 3 ? 0 : 1, b: 2 + (i % 4), at: now - (i + 1) * 864e5, r: 2 + (i % 4) }
    ])
  );
  return {
    ...extra,
    learn: { tj },
    v: 10,
    profile: {
      name: g.ad ? '' : 'Bashir',
      hue: 'gold',
      since: iso(new Date(now - 40 * 864e5)),
      onboarded: true,
      gender: g.her ? 'f' : 'm'
    },
    loc: g.ad
      ? {
          lat: 34.03,
          lng: -5,
          name: g.ar ? 'فاس' : 'Fez',
          city: 'Fez',
          country: 'Morocco',
          cc: 'MA',
          src: 'city',
          tz: 'Africa/Casablanca'
        }
      : { lat: 6.5244, lng: 3.3792, name: 'Lagos', city: 'Lagos', country: 'Nigeria', cc: 'NG', src: 'city', tz: 1 },
    prefs: Object.assign(
      { theme: g.theme, lang: g.ar ? 'ar' : null },
      g.phone && { recite: { morning: { mode: 'auto', times: 'full' }, evening: { mode: 'voice', times: 'full' } } }
    ),
    hints: {
      hzlook: 1,
      counting: 1,
      tracker: 1,
      reader: 1,
      today: 1,
      sura: 1,
      'pace-tap': 1,
      fingers: 1,
      greet: t,
      lastBackupAt: now
    },
    saved: ['morning|kursi', 'morning|ikhlas', 'sleep|z-quls'],
    done,
    prayed,
    tasbih: {
      cur: 'subhanallah',
      target: 33,
      days,
      total,
      per: {
        subhanallah: Math.round(total * 0.4),
        alhamdulillah: Math.round(total * 0.35),
        allahuakbar: Math.round(total * 0.25)
      }
    }
  };
}

/* the pictures look as they do with the recordings on the phone, but nothing is fetched and nothing sounds */
const SILENT =
  'window.ADHKAR_WEB_AUDIO=true;window.Audio=class{play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}};';

const BRIDGE = `window.AndroidBridge=new Proxy({weather(){},audioHave(q){return q},
  notifState(){return '{"granted":true,"exact":true}'},overlayOk(){return true},reciteState(){return '{}'}},
  {get(t,k){return k in t?t[k]:k==='then'?undefined:function(){return ''}},has(){return true}});`;

/* the Ramaḍān page's parts, each scrolled to the top of the screen, for the guide */
const PARTS = { fasts: 'rm-fasts', taraweeh: 'rm-tw', khatm: 'rm-kh', nights: 'rm-ten', qada: 'rm-qada' };

/* the sky by itself: the welcome's stage (web/js/sky.js) with the page taken away. GS_MASJID, GS_HOUR (minutes after
   Maghrib) and GS_CITY="lat,lng" change what stands in it */
async function scenes(page, shots, dir) {
  const [lat, lng] = (process.env.GS_CITY || '41.01,28.98').split(','),
    mins = +(process.env.GS_HOUR || 16);
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const [name, [size, clip]] of Object.entries(shots)) {
    await page.size(...size);
    await page.eval(
      `(function(){A.stage.end();document.getElementById('app').style.display='none';
        document.querySelectorAll('body>nav,body>aside,.tabbar,#rail').forEach(function(e){e.style.display='none'});
        A.S.loc={lat:${lat},lng:${lng},name:'',city:'',country:'',cc:'TR',src:'city',tz:'Europe/Istanbul'};
        ${process.env.GS_MASJID ? `A.S.prefs.masjid='${process.env.GS_MASJID}';` : ''}
        A.stage.to(function(t){return +t.maghrib+${mins}*60000});A.stage.foot(innerHeight);return 1})()`
    );
    await page.wait(6000);
    const r = await page.send('Page.captureScreenshot', { format: 'png', ...(clip && { clip }) });
    fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(r.result.data, 'base64'));
    console.log('scene', name);
  }
}

/* one group, inside headless Edge */
async function run(page) {
  const name = process.env.GS_GROUP,
    g = GROUPS[name];
  const dir = g.play && !HI ? path.join(ROOT, 'build', 'play-raw', g.dir || name) : path.join(SHOTS, g.dir || name);
  const dpr = HI ? 6 : 2;
  fs.mkdirSync(dir, { recursive: true });
  /* without a date of its own, a group is taken this morning after Fajr, while the morning adhkār are open
     (taken on the real clock in the evening, the guide would show them closed) */
  const at = g.at ? new Date(g.at).getTime() : new Date().setHours(6, 20, 0, 0);
  const clock = true
    ? `(function(){var off=${at}-Date.now(),D=Date;function F(){return arguments.length?new(Function.prototype.bind.apply(D,[null].concat([].slice.call(arguments)))):new D(D.now()+off)}F.prototype=D.prototype;F.now=function(){return D.now()+off};F.UTC=D.UTC;F.parse=D.parse;Date=F;})();`
    : '';
  const seed = `localStorage.clear();localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(sample(at, g)))});`;
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: clock + SILENT + seed + (g.phone ? BRIDGE : '') });
  if (g.play) await page.size(g.play[0], g.play[1], HI ? 3 : g.play[2]);
  else if (g.desk) await page.size(1600, 1000, HI ? 2.4 : 1);
  else await page.size(360, 746, dpr);
  if (g.touch) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.send('Page.navigate', { url: ORIGIN + (g.desk ? '?desk' : '') });
  await page.wait(3500);
  const shots = Array.isArray(g.shots) ? Object.fromEntries(g.shots.map((s) => [s, PHONE[s]])) : g.shots;
  /* GS_ONLY="answered,calendar" retakes only those */
  if (process.env.GS_ONLY) {
    const only = process.env.GS_ONLY.split(',');
    Object.keys(shots).forEach((k) => only.indexOf(k) < 0 && delete shots[k]);
  }
  if (g.scene) return scenes(page, shots, dir);
  /* start from Today so every page is reached the way a person reaches it */
  await page.eval("location.hash='#/';1");
  await page.wait(1200);
  for (const [shot, route] of Object.entries(shots)) {
    /* from its parent tab each time, so the key back and active tab match */
    if (route.indexOf('#/quran/') === 0) {
      await page.eval("location.hash='#/quran';1");
      await page.wait(500);
    } else if (route.indexOf('#/') === 0 || route === 'notebook') {
      await page.eval("location.hash='#/';1");
      await page.wait(500);
    }
    if (route === 'pal') {
      await page.eval("location.hash='#/';1");
      await page.wait(1200);
      await page.eval('Desk.palette();1');
      await page.wait(400);
      await page.eval(
        "(function(){var i=document.getElementById('pal-q');i.value='kursi';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()"
      );
      await page.wait(900);
    } else if (route === 'island') {
      /* the floating reminder over Today, a few counts into a set of 33 (it counts by itself; a tap would pause it) */
      await page.eval("location.hash='#/';1");
      await page.wait(1500);
      /* headless Edge reports the page hidden; the island waits for a page someone is looking at */
      await page.eval("Object.defineProperty(document,'hidden',{configurable:true,get:function(){return false}});1");
      await page.eval('A.nudgeNow();1');
      await page.wait(300);
      /* its entrance waits for a frame, which a hidden page never paints */
      await page.eval("(function(){var e=document.querySelector('.dnudge');if(e)e.classList.add('in');return 1})()");
      await page.wait(1400);
      /* it asks first: the first tap begins the count */
      await page.eval("(function(){var e=document.querySelector('.dnudge .dn-main');if(e)e.click();return !!e})()");
      for (let i = 0; i < 60; i++) {
        const n = await page.eval(
          "parseInt(((document.querySelector('.dnudge .dn-n')||{}).textContent||'0').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632),10)||0"
        );
        if (n >= 5) break;
        await page.wait(400);
      }
      await page.wait(300);
    } else if (route === 'handsfree') {
      /* as it looks on a phone with the recordings on it: part way through a recitation (nothing sounds here) */
      await page.eval(
        `(function(){
          A._readerIntent={guided:true};location.hash='#/r/morning/0';return 1})()`
      );
      await page.wait(1800);
      await page.eval('__native.onAudioPos(0,1,21000,38000,true);1');
      await page.wait(300);
    } else if (route.indexOf('wx:') === 0) {
      await page.eval(
        `(function(){var s=A.S,c=${route.slice(3)},n=Math.floor(Date.now()/1000);
          s.loc={lat:51.5,lng:-0.12,name:'London',city:'London',country:'United Kingdom',cc:'GB',src:'city',tz:'Europe/London'};
          s.prefs.weather=true;s.hints.wx=s.hints.overlayNote=1;A.save(true);location.hash='#/';A.wx.refresh(true);
          __native.onWeather(JSON.stringify({current:{time:n,weather_code:c,temperature_2m:c>70?-2:9,cloud_cover:95,
            wind_speed_10m:16,precipitation:0.5,snow_depth:c>70?0.06:0},
            hourly:{time:[n-7200,n-3600],precipitation:c>70?[0,0]:[2,3]}}));A.rerender();return 1})()`
      );
      await page.wait(7000);
    } else if (route.indexOf('estate:') === 0) {
      /* an estate divided among a family that is nobody's */
      const one = {
        id: 'a',
        sex: 'm',
        cur: g.ar ? 'SAR' : 'GBP',
        fam: { wife: 1, son: 2, daughter: 1, mother: 1 },
        own: [
          { n: g.ar ? 'البيت' : 'Home', v: '180,000' },
          { n: g.ar ? 'مدخرات' : 'Savings', v: '64,000' }
        ],
        debts: [{ n: g.ar ? 'قرض' : 'Loan', v: '4,000' }]
      };
      await page.eval(
        `localStorage.setItem('adhkar.estate.v1',${JSON.stringify(JSON.stringify({ v: 2, at: 0, all: [one] }))});location.hash='#/wasiyyah/other';1`
      );
      await page.wait(900);
      await page.eval(`location.hash='#/wasiyyah/other/${route.slice(7)}';1`);
      await page.wait(1500);
    } else if (route.indexOf('tajwid:') === 0) {
      /* one verse's rules, opened from the Tajwīd page (a sheet would dim the muṣḥaf behind it) */
      const [, sura, aya] = route.split(':');
      await page.eval("location.hash='#/quran/tajwid';1");
      await page.wait(1500);
      await page.eval(`A.quran.ui.tajwid(${sura},${aya});1`);
      await page.wait(1100);
    } else if (route === 'find') {
      /* a verse found by its meaning */
      await page.eval("location.hash='#/search';1");
      await page.wait(1200);
      await page.eval(
        `(function(){var i=document.querySelector('input');i.value=${JSON.stringify(g.ar ? 'تطمئن القلوب' : 'hearts find comfort')};i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`
      );
      await page.wait(2500);
    } else if (route === 'masjids') {
      /* the masjids to choose from, opened from the masjid on Today */
      await page.eval('A.closeSheets();location.hash="#/";1');
      await page.wait(1200);
      await page.eval('A.land.sheet();1');
      await page.wait(1600);
    } else if (route === 'travel') {
      await page.eval(
        '(function(){A.S.travel=A.S.travel||{};A.S.travel.day=A.today();A.save(true);if(location.hash==="#/salah")A.rerender();else location.hash="#/salah";return 1})()'
      );
      await page.wait(1500);
    } else if (route === 'notebook' || route === 'notebook-checked') {
      const ar = !!g.ar;
      const nbData = ar
        ? {
            v: 2,
            habits: [
              { id: 'h1', name: 'قراءة صفحتين من القرآن بعد الفجر', daysBack: [6, 5, 3, 2, 1, 0] },
              { id: 'h2', name: 'صلة الوالدين قبل المساء', daysBack: [5, 4, 2, 1] }
            ],
            entries: [
              { kind: 'day', daysBack: 0, text: 'الحمد لله على صباحٍ هادئ بعد الفجر ووقتٍ مطمئن مع كتاب الله.' },
              { kind: 'note', daysBack: 1, text: 'تخصيص عصر الجمعة لصلة الرحم وقراءة سورة الكهف.' },
              { kind: 'will', daysBack: 2, text: 'ملاحظات شخصية حول الأمانات العائلية والصدقات الجارية.' }
            ]
          }
        : {
            v: 2,
            habits: [
              { id: 'h1', name: 'Read two pages of Qurʾān after Fajr', daysBack: [6, 5, 3, 2, 1, 0] },
              { id: 'h2', name: 'Call parents before evening', daysBack: [5, 4, 2, 1] }
            ],
            entries: [
              {
                kind: 'day',
                daysBack: 0,
                text: 'Grateful for a quiet morning after Fajr and unhurried time with the Qurʾān.'
              },
              {
                kind: 'note',
                daysBack: 1,
                text: 'Keep Friday afternoons clear for family visits and reading Sūrat al-Kahf.'
              },
              {
                kind: 'will',
                daysBack: 2,
                text: 'Personal notes on family trusts, charity wishes, and commitments to honour.'
              }
            ]
          };
      await page.eval(
        `(async function(){
          var today=A.today(), spec=${JSON.stringify(nbData)};
          var payload={
            v:2,
            habits:spec.habits.map(function(h){
              return {id:h.id,name:h.name,created:A.shift(today,-14),days:h.daysBack.map(function(d){return A.shift(today,-d)}).sort()};
            }),
            entries:spec.entries.map(function(e){
              return {kind:e.kind,day:A.shift(today,-e.daysBack),text:e.text};
            })
          };
          var enc=new TextEncoder(), salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
          var seed=await crypto.subtle.importKey('raw',enc.encode('sakinah9'),'PBKDF2',false,['deriveKey']);
          var key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:600000},seed,{name:'AES-GCM',length:256},false,['encrypt']);
          var buf=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv,additionalData:enc.encode('ADK1')},key,enc.encode(JSON.stringify(payload)));
          var pack=function(d){var u=new Uint8Array(d),s='';for(var i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
          localStorage.setItem('adhkar.private.v1',['ADK1',pack(salt),pack(iv),pack(buf)].join('.'));
          return 1;
        })()`
      );
      if (route === 'notebook-checked') {
        await page.eval("location.hash='#/journal';1");
        await page.wait(500);
      }
      await page.eval("location.hash='#/notebook';1");
      await page.wait(1000);
      await page.eval(
        "(function(){var p=document.getElementById('pass');if(p)p.value='sakinah9';var b=document.querySelector('[data-nb=\"unlock\"]');if(b)b.click();return 1})()"
      );
      for (let i = 0; i < 60 && !(await page.eval("!!document.querySelector('[data-nb=section]')")); i++)
        await page.wait(100);
      if (!(await page.eval("!!document.querySelector('[data-nb=section]')")))
        throw Error('Sample notebook did not unlock');
      if (route === 'notebook-checked' || (g.desk && g.theme === 'light')) {
        await page.eval("document.querySelector('[data-nb=section][data-kind=habits]').click();true");
      }
      await page.wait(600);
      if (route === 'notebook-checked') {
        await page.eval(
          '(function(){var b=document.querySelector(\'[data-nb="habit-toggle"][data-id="h2"]\');if(b)b.click();return 1})()'
        );
        await page.wait(900);
      }
    } else if (route.indexOf('rail:') === 0) {
      await page.eval(
        `[].slice.call(document.querySelectorAll('#rail a,#rail button')).filter(function(e){return e.textContent.indexOf(${JSON.stringify(route.slice(5))})>=0})[0].click();1`
      );
      await page.wait(1600);
    } else {
      const [hash, tap] = route.split('|');
      await page.eval(`location.hash=${JSON.stringify(hash)};1`);
      await page.wait(1500);
      if (hash.indexOf('#/q/') === 0) {
        for (let i = 0; i < 40; i++) {
          const ready = await page.eval("!!document.querySelector('.q-pg:not(.q-wait)')");
          if (ready) break;
          await page.wait(150);
        }
        await page.wait(300);
      }
      if (tap) {
        await page.eval(`(function(){var b=document.querySelector(${JSON.stringify(tap)});if(b)b.click();return 1})()`);
        await page.wait(1100);
      }
    }
    if (shot === 'plan-fast') {
      await page.eval(
        '(function(){var b=document.querySelector(\'[data-a="cal-day"]:not(.past)\')||document.querySelector(\'[data-a="cal-day"]\');if(b)b.click();return 1})()'
      );
      await page.wait(900);
    }
    await page.eval('window.scrollTo(0,0);1');
    if (PARTS[shot] && route === '#/ramadan')
      await page.eval(
        `(function(){var e=document.querySelector('.${PARTS[shot]}'),h=e.previousElementSibling;window.scrollTo(0,((h&&h.classList.contains('sec')?h:e).getBoundingClientRect().top)-70);return 1})()`
      );
    await page.wait(250);
    /* headless Edge counts the page as hidden and may not advance its entrance animations: end each one, so a picture
       never catches cards part way into place. One that the scroll itself moves is left alone: ended, it would show a
       header's bar over a page that stands still */
    await page.eval(
      'document.getAnimations().forEach(function(a){try{if(a.timeline!==document.timeline)return;var t=a.effect&&a.effect.getComputedTiming();if(t&&t.endTime!==Infinity)a.finish()}catch(e){}});1'
    );
    await page.wait(150);
    /* a whole page: the window grows to the page's full height for one picture */
    const full = (g.full || []).indexOf(shot) >= 0;
    if (full) {
      const h = await page.eval('Math.ceil(document.documentElement.scrollHeight)');
      await page.size(360, h, HI ? 3 : 2);
      await page.wait(1200);
    }
    /* a 4K PNG is too large a message for the browser's connection */
    const r = await page.send('Page.captureScreenshot', HI ? { format: 'webp', quality: 96 } : { format: 'png' });
    if (full) await page.size(360, 746, dpr);
    const png = path.join(dir, shot + (g.suffix || '') + (HI ? '.webp' : '.png'));
    fs.writeFileSync(png, Buffer.from(r.result.data, 'base64'));
    if (route === 'pal') await page.eval('Desk.palette();1');
    if (route === 'travel') await page.eval('(function(){if(A.S.travel)A.S.travel.day="";A.save(true);return 1})()');
    console.log(name, shot);
  }
  if (page.errs.length) console.log('page errors:', page.errs.slice(0, 5).join(' | '));
}

if (process.env.GS_GROUP) module.exports = run;
else {
  /* the runner: each group in its own browser, then every PNG to WebP (phone shots cropped to 720 x 1491) */
  const named = process.argv.slice(2),
    queue = (named.length ? named : Object.keys(USED)).map((name, i) => ({ name, i, attempt: 1 }));
  /* headless Edge now and then stops answering mid-group: give each group six minutes, and one more try, on a port and
     a profile of its own, so a browser that outlives its run never blocks the next */
  const one = (job) =>
    new Promise((ok) => {
      const args = [path.join(__dirname, 'cdp.js'), __filename, path.join(ROOT, 'build', 'shots')];
      const child = spawn(process.execPath, args.concat(String(9471 + job.i * 2 + job.attempt - 1)), {
        stdio: 'inherit',
        timeout: 6 * 60 * 1000,
        killSignal: 'SIGKILL',
        env: Object.assign({}, process.env, named.length ? {} : { GS_ONLY: USED[job.name] }, {
          GS_GROUP: job.name,
          CDP_ORIGIN: ORIGIN,
          CDP_PROFILE: path.join(process.env.TEMP, 'adhkar-shots', process.pid + '-' + job.i + '-' + job.attempt)
        })
      });
      child.on('exit', (code) => {
        if (code) {
          console.log(job.name, 'stopped answering' + (job.attempt === 1 ? '; once more' : '; skipped'));
          if (job.attempt++ === 1) queue.push(job);
        }
        ok();
      });
    });
  const worker = async () => {
    while (queue.length) await one(queue.shift());
  };
  const web = process.env.GS_WEB || path.join(ROOT, 'web');
  (process.env.GS_ORIGIN ? Promise.resolve() : require('./serve')(web, PORT)).then(async (server) => {
    await Promise.all(Array.from({ length: +process.env.GS_JOBS || 6 }, worker));
    if (server) server.close();
    convert();
  });
}
/* PNG to WebP, all processors at once */
function convert() {
  execFileSync(
    'python',
    [
      '-I',
      '-c',
      `
import glob, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
def one(f):
    im = Image.open(f).convert('RGB')
    if im.width == 720 and not f.endswith('-full.png'): im = im.crop((0, 0, 720, 1491))
    im.save(f[:-4] + '.webp', quality=${HI ? 95 : 84}, method=${HI ? 4 : 6})
    os.remove(f)
with ThreadPoolExecutor(8) as ex: list(ex.map(one, glob.glob(${JSON.stringify(SHOTS.replace(/\\/g, '/'))} + '/*/*.png')))
`
    ],
    { stdio: 'inherit' }
  );
}
