/* Renders the Google Play screenshots via tools/cdp.js: all in 4K (3840 on the long side): 8 phone (9:16), 6 tablet (16:9) and
   5 foldable (square and 4:3 opened, 10:16 closed). Phone screens come from the guide's shots;
   tablet and foldable screens from `node tools/guide-shots.js play-tab-light play-tab play-tab-ar play-tab-ramadan
   play-fold play-fold-light play-fold-ar` (with GS_4K=1; the Android tablet layout, into build/play-raw). Every device sits whole.
   Usage: node tools/cdp.js tools/play_shots.js dist/play-assets */
const fs = require('fs');
const path = require('path');
const capture = require('./capture4k');

const ROOT = path.resolve(__dirname, '..');
const OUT_PHONE = path.join(ROOT, 'dist', 'play-assets', 'phone');
const OUT_TABLET = path.join(ROOT, 'dist', 'play-assets', 'tablet');
const OUT_FOLD = path.join(ROOT, 'dist', 'play-assets', 'fold');
const SIZE = { phone: [1080, 1920], tablet: [1920, 1080], fsq: [1800, 1800], f43: [2048, 1536], fout: [1200, 1920] };

/* the sharpest copy of each screen: the 4K still where there is one */
const sharp = (card) => {
  const c = { ...card };
  for (const k of ['img', 'img2']) {
    const m = /(?:guide\/shots|play-raw)\/(.+)\.(?:webp|png)$/.exec(c[k] || '');
    if (m && fs.existsSync(path.join(ROOT, 'dist', 'stills-4k', m[1] + '.webp')))
      c[k] = `../dist/stills-4k/${m[1]}.webp`;
  }
  return c;
};

const CARDS = [
  /* phone */
  {
    file: path.join(OUT_PHONE, '01-today.png'),
    kind: 'phone',
    layout: 'dual',
    seed: 101,
    aura1: 'rgba(241,213,158,.24)',
    aura2: 'rgba(120,110,210,.20)',
    kicker: 'YOUR DAY IN REMEMBRANCE',
    headline: 'Your whole day,<br><em>prayer by prayer</em>',
    sub: 'The sky follows your own sunrise and sunset, with the next prayer and what to say now',
    pills: ['Works offline', 'No ads, no account', 'Dark and light'],
    img: '../docs/guide/shots/dark/today.webp',
    img2: '../docs/guide/shots/light/today.webp'
  },
  {
    file: path.join(OUT_PHONE, '02-quran.png'),
    kind: 'phone',
    layout: 'dual',
    seed: 252,
    aura1: 'rgba(241,213,158,.24)',
    aura2: 'rgba(110,165,220,.22)',
    kicker: 'THE HOLY QURʾĀN',
    headline: 'The whole Qurʾān,<br><em>page by page</em>',
    sub: 'All 604 pages in Madinah Muṣḥaf script, with khatm, memorisation, 41 recitations and a floating player',
    pills: ['604-page Muṣḥaf', '41 recitations', 'Memorise &amp; revise'],
    img: '../docs/guide/shots/dark/qpage.webp',
    img2: '../docs/guide/shots/light/quran.webp'
  },
  {
    file: path.join(OUT_PHONE, '03-adhkar-reader.png'),
    kind: 'phone',
    day: true,
    layout: 'dual',
    seed: 303,
    kicker: 'MORNING &amp; EVENING ADHKĀR',
    headline: 'Read, listen<br><em>and memorise</em>',
    sub: 'Ḥiṣn al-Muslim in clear Arabic, and hands-free recitation that moves on by itself',
    pills: ['Graded hadith', 'Hands-free', 'Count your own way'],
    img: '../docs/guide/shots/extra/handsfree-light.webp',
    img2: '../docs/guide/shots/light/collection.webp'
  },
  {
    file: path.join(OUT_PHONE, '04-reminder-widgets.png'),
    kind: 'phone',
    layout: 'widgets',
    seed: 202,
    aura1: 'rgba(100,175,235,.22)',
    aura2: 'rgba(241,213,158,.20)',
    kicker: 'REMINDERS &amp; WIDGETS',
    headline: 'A gentle reminder<br><em>wherever you are</em>',
    sub: 'A small dhikr that counts with you, and widgets you can use without opening the app',
    pills: ['Mark a prayer', 'Qurʾān page', 'Count'],
    img: '../docs/guide/shots/extra/island.webp',
    img2: '../docs/guide/shots/extra/widgets.webp'
  },
  {
    file: path.join(OUT_PHONE, '05-salah-qibla.png'),
    kind: 'phone',
    layout: 'dual',
    seed: 505,
    aura1: 'rgba(127,224,187,.22)',
    aura2: 'rgba(241,213,158,.18)',
    kicker: 'PRAYER TIMES &amp; QIBLA',
    headline: 'Prayer times<br><em>without the internet</em>',
    sub: 'Accurate times anywhere, your masjid&rsquo;s iqāmah, and a Qibla compass you can feel',
    pills: ['18 calculation methods', 'Silent during prayer'],
    img: '../docs/guide/shots/light/salah.webp',
    img2: '../docs/guide/shots/dark/qibla.webp'
  },
  {
    file: path.join(OUT_PHONE, '06-dua-notebook.png'),
    kind: 'phone',
    layout: 'dual',
    seed: 404,
    aura1: 'rgba(164,141,242,.26)',
    aura2: 'rgba(241,213,158,.20)',
    kicker: 'DUʿĀʾ &amp; NOTEBOOK',
    headline: 'Know when to ask,<br><em>and keep it private</em>',
    sub: 'The times duʿāʾ is answered, and a locked notebook for your waṣiyyah, habits and reflections',
    pills: ['Fingerprint unlock', 'Sealed Waṣiyyah', 'On device'],
    img: '../docs/guide/shots/dark/answered.webp',
    img2: '../docs/guide/shots/dark/notebook.webp'
  },
  {
    file: path.join(OUT_PHONE, '07-friday-ramadan.png'),
    kind: 'phone',
    day: true,
    layout: 'dual',
    seed: 707,
    kicker: 'FRIDAY &amp; RAMAḌĀN',
    headline: 'Made for Friday<br><em>and Ramaḍān</em>',
    sub: 'Al-Kahf in Madinah Muṣḥaf script with 41 recitations; suḥūr, ifṭār, tarāwīḥ and a khatm plan',
    pills: ['Sūrat al-Kahf', '30-juzʾ khatm', 'Tarāwīḥ mode'],
    img: '../docs/guide/shots/friday/today-light.webp',
    img2: '../docs/guide/shots/ramadan/today-light.webp'
  },
  {
    file: path.join(OUT_PHONE, '08-arabic-watch.png'),
    kind: 'phone',
    layout: 'everywhere',
    seed: 808,
    aura1: 'rgba(241,213,158,.22)',
    aura2: 'rgba(127,224,187,.18)',
    kicker: 'ARABIC · WEAR OS · PRIVATE',
    headline: 'In Arabic, on your watch,<br><em>and private</em>',
    sub: 'The whole app in Arabic, a Wear OS app, and sync with Windows over your own Wi-Fi',
    pills: ['العربية', 'No ads, no account', 'Open source'],
    wear: '../docs/guide/shots/watch/wear-trio.webp',
    img: '../docs/guide/shots/ar/today.webp',
    img2: '../docs/guide/shots/ar/quran.webp'
  },

  /* tablet, 16:9: the Android tablet layout */
  {
    file: path.join(OUT_TABLET, '01-tablet-today.png'),
    kind: 'tablet',
    day: true,
    layout: 'tablet',
    seed: 901,
    kicker: 'TABLETS',
    headline: 'Your day <em>at a glance</em>',
    sub: 'Prayer times, adhkār and reminders side by side on a larger screen',
    img: '../build/play-raw/tab/today-light.png'
  },
  {
    file: path.join(OUT_TABLET, '02-tablet-quran.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 907,
    aura1: 'rgba(241,213,158,.24)',
    kicker: 'THE HOLY QURʾĀN',
    headline: 'Two pages open, <em>like the Muṣḥaf</em>',
    sub: 'All 604 pages in Madinah script, with verse highlighting and 41 recitations',
    img: '../build/play-raw/tab/quran.png'
  },
  {
    file: path.join(OUT_TABLET, '03-tablet-reader.png'),
    kind: 'tablet',
    day: true,
    layout: 'tablet',
    seed: 902,
    kicker: 'READING',
    headline: 'Room to <em>read and reflect</em>',
    sub: 'The list and the text together, with transliteration, translation and audio',
    img: '../build/play-raw/tab/reader-light.png'
  },
  {
    file: path.join(OUT_TABLET, '04-tablet-dua.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 903,
    aura1: 'rgba(164,141,242,.26)',
    kicker: 'TIMES TO MAKE DUʿĀʾ',
    headline: 'Every time <em>duʿāʾ is answered</em>',
    sub: 'Tap a time on the dial to read its hadith and open your private duʿāʾ journal',
    img: '../build/play-raw/tab/answered.png'
  },
  {
    file: path.join(OUT_TABLET, '05-tablet-salah.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 904,
    aura1: 'rgba(127,224,187,.22)',
    kicker: 'PRAYER',
    headline: 'Each prayer, <em>in order</em>',
    sub: 'Today&rsquo;s times, your masjid&rsquo;s iqāmah and a guide to each step of the prayer',
    img: '../build/play-raw/tab/salah.png'
  },
  {
    file: path.join(OUT_TABLET, '06-tablet-arabic.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 905,
    kicker: 'ARABIC',
    headline: 'Fully at home <em>in Arabic</em>',
    sub: 'Right-to-left throughout, with Arabic numerals and the original sources',
    img: '../build/play-raw/tab/today-ar.png'
  },
  {
    file: path.join(OUT_TABLET, '07-tablet-ramadan.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 906,
    aura1: 'rgba(241,213,158,.24)',
    kicker: 'RAMAḌĀN',
    headline: 'Suḥūr, ifṭār <em>and your khatm</em>',
    sub: 'Ramaḍān mode starts on its own: fasts, tarāwīḥ, the Qurʾān by juzʾ and the last ten nights',
    img: '../build/play-raw/tab/month-ramadan.png'
  },

  /* foldable: opened 1:1, opened 4:3, closed 10:16, then three more */
  {
    file: path.join(OUT_FOLD, '01-fold-open-square.png'),
    kind: 'fsq',
    layout: 'fold',
    seed: 951,
    kicker: 'FOLDABLES · OPEN',
    headline: 'Unfold for <em>more room</em>',
    sub: 'The layout widens to use the whole inner screen',
    img: '../build/play-raw/fold/today.png'
  },
  {
    file: path.join(OUT_FOLD, '02-fold-quran.png'),
    kind: 'f43',
    layout: 'fold',
    seed: 956,
    aura1: 'rgba(241,213,158,.24)',
    kicker: 'FOLDABLES · QURʾĀN',
    headline: 'Open for <em>clear reading</em>',
    sub: 'All 604 pages in Madinah Muṣḥaf script across the full inner screen',
    img: '../build/play-raw/fold/quran.png'
  },
  {
    file: path.join(OUT_FOLD, '03-fold-open-dua.png'),
    kind: 'f43',
    day: true,
    layout: 'fold',
    seed: 952,
    kicker: 'FOLDABLES · OPEN',
    headline: 'Each time<br><em>with its hadith</em>',
    sub: 'When duʿāʾ is answered today, and the narration behind each',
    img: '../build/play-raw/fold/answered-light.png'
  },
  {
    file: path.join(OUT_FOLD, '04-fold-closed.png'),
    kind: 'fout',
    layout: 'single-tall',
    seed: 953,
    aura1: 'rgba(241,213,158,.24)',
    aura2: 'rgba(72,188,162,.18)',
    kicker: 'FOLDABLES · CLOSED',
    headline: 'Folded, it&rsquo;s <em>just your phone</em>',
    sub: 'The cover screen gets the full app, floating reminder included',
    img: '../docs/guide/shots/extra/island.webp'
  },
  {
    file: path.join(OUT_FOLD, '05-fold-learn.png'),
    kind: 'fsq',
    day: true,
    layout: 'fold',
    seed: 954,
    kicker: 'LEARN THE PRAYER',
    headline: 'Each position, <em>step by step</em>',
    sub: 'Illustrated, with what to say and the evidence for it',
    img: '../build/play-raw/fold/learn-light.png'
  },
  {
    file: path.join(OUT_FOLD, '06-fold-arabic.png'),
    kind: 'f43',
    layout: 'fold',
    seed: 955,
    aura1: 'rgba(127,224,187,.22)',
    kicker: 'ARABIC',
    headline: 'Prayer times <em>in Arabic</em>',
    sub: 'Every screen right to left, with Arabic numerals',
    img: '../build/play-raw/fold/salah-ar.png'
  }
];

module.exports = async (page) => {
  fs.mkdirSync(OUT_PHONE, { recursive: true });
  fs.mkdirSync(OUT_TABLET, { recursive: true });
  fs.mkdirSync(OUT_FOLD, { recursive: true });
  const htmlUrl = 'file:///' + path.join(ROOT, 'tools', 'play_shots.html').replace(/\\/g, '/').replace(/ /g, '%20');
  await page.size(1080, 1920, 2);
  await page.send('Page.navigate', { url: htmlUrl });
  await page.wait(400);

  let curW = 1080,
    curH = 1920;
  /* PLAY_ONLY=tablet redraws only the files whose name holds it */
  for (const card of CARDS.filter((c) => new RegExp(process.env.PLAY_ONLY || '.').test(c.file))) {
    const [w, h] = SIZE[card.kind];
    if (w !== curW || h !== curH) {
      await page.size(w, h, 3840 / Math.max(w, h));
      curW = w;
      curH = h;
      await page.wait(150);
    }
    await page.eval(`window.renderCard(${JSON.stringify(sharp(card))});1`);
    await page.eval(`(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(i => i.complete ? i.decode().catch(()=>{}) : new Promise(r => { i.onload = i.onerror = r; })));
      return 1;
    })()`);
    await page.wait(120);
    await capture(page, card.file, w, h);
    console.log('wrote', path.relative(ROOT, card.file));
  }
};
