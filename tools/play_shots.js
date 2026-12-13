/* Renders the Google Play screenshots via tools/cdp.js: 8 phone (1080 x 1920), 6 tablet (1920 x 1080, 16:9) and
   5 foldable (1800 x 1800 opened, 2048 x 1536 opened, 1200 x 1920 closed). Phone screens come from the guide's shots;
   tablet and foldable screens from `node tools/guide-shots.js play-tab-light play-tab play-tab-ar play-tab-ramadan
   play-fold play-fold-light play-fold-ar` (the Android tablet layout, into build/play-raw). Every device sits whole.
   Usage: node tools/cdp.js tools/play_shots.js dist/play-assets */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_PHONE = path.join(ROOT, 'dist', 'play-assets', 'phone');
const OUT_TABLET = path.join(ROOT, 'dist', 'play-assets', 'tablet');
const OUT_FOLD = path.join(ROOT, 'dist', 'play-assets', 'fold');
const SIZE = { phone: [1080, 1920], tablet: [1920, 1080], fsq: [1800, 1800], f43: [2048, 1536], fout: [1200, 1920] };

const CARDS = [
  /* phone */
  {
    file: path.join(OUT_PHONE, '01-floating-reminder.png'),
    kind: 'phone',
    layout: 'single-tall',
    seed: 101,
    aura1: 'rgba(241,213,158,.24)',
    aura2: 'rgba(72,188,162,.18)',
    kicker: 'FLOATING REMINDER',
    headline: 'A gentle reminder<br><em>over any app</em>',
    sub: 'A small dhikr reminder by the camera that counts a set of 33 with you',
    pills: ['Counts at your pace', 'Tap to pause', 'Swipe up to close'],
    img: '../build/notch-qa/running.png'
  },
  {
    file: path.join(OUT_PHONE, '02-widgets.png'),
    kind: 'phone',
    layout: 'widgets',
    seed: 202,
    aura1: 'rgba(100,175,235,.22)',
    aura2: 'rgba(241,213,158,.20)',
    kicker: 'HOME-SCREEN WIDGETS',
    headline: 'Prayer times<br><em>at a glance</em>',
    sub: 'The next prayer with a live countdown, the day&rsquo;s times and a dhikr for today',
    pills: ['Live countdown', 'Dhikr of the day'],
    img: '../build/notch-qa/next-prayer.png',
    img2: '../build/notch-qa/daily-widget.png'
  },
  {
    file: path.join(OUT_PHONE, '03-adhkar-reader.png'),
    kind: 'phone',
    day: true,
    layout: 'dual',
    seed: 303,
    kicker: 'MORNING &amp; EVENING ADHKĀR',
    headline: 'Read, listen<br><em>and memorise</em>',
    sub: 'Ḥiṣn al-Muslim in clear Arabic, with transliteration, translation and recitation',
    pills: ['Day and night themes', 'Graded hadith', 'Repeat after the reciter'],
    img: '../docs/guide/shots/light/today.webp',
    img2: '../docs/guide/shots/light/reader.webp'
  },
  {
    file: path.join(OUT_PHONE, '04-times-for-dua.png'),
    kind: 'phone',
    layout: 'single',
    seed: 404,
    aura1: 'rgba(164,141,242,.26)',
    aura2: 'rgba(241,213,158,.20)',
    kicker: 'TIMES TO MAKE DUʿĀʾ',
    headline: 'Know when duʿāʾ<br><em>is answered</em>',
    sub: 'The times named in authentic hadith, on a 24-hour dial for your city',
    pills: ['Last third of the night', 'Between adhān and iqāmah', 'The hour on Friday'],
    img: '../docs/guide/shots/dark/answered.webp'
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
    pills: ['14 calculation methods', 'Silent during prayer'],
    img: '../docs/guide/shots/light/salah.webp',
    img2: '../docs/guide/shots/dark/qibla.webp'
  },
  {
    file: path.join(OUT_PHONE, '06-learn-prayer.png'),
    kind: 'phone',
    layout: 'dual',
    seed: 606,
    aura1: 'rgba(241,213,158,.20)',
    aura2: 'rgba(110,165,220,.20)',
    kicker: 'LEARN THE PRAYER',
    headline: 'Prayer, wuḍūʾ and ghusl<br><em>step by step</em>',
    sub: 'Each pillar, obligation and sunnah explained with its evidence, from Fajr to Witr',
    pills: ['Illustrated wuḍūʾ and ghusl', 'Short quiz', 'For sisters too'],
    img: '../docs/guide/shots/dark/learn-fajr.webp',
    img2: '../docs/guide/shots/dark/wudu.webp'
  },
  {
    file: path.join(OUT_PHONE, '07-friday-ramadan.png'),
    kind: 'phone',
    day: true,
    layout: 'dual',
    seed: 707,
    kicker: 'FRIDAY &amp; RAMAḌĀN',
    headline: 'Sūrat al-Kahf<br><em>and Ramaḍān</em>',
    sub: 'Al-Kahf in Madinah Muṣḥaf script with recitation; suḥūr, ifṭār, tarāwīḥ and a khatm plan',
    pills: ['Mishary al-ʿAfāsī', '30-juzʾ khatm', 'The last ten nights'],
    img: '../docs/guide/shots/friday/kahf-light.webp',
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
    img2: '../docs/guide/shots/ar/answered.webp'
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
    file: path.join(OUT_TABLET, '02-tablet-reader.png'),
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
    file: path.join(OUT_TABLET, '03-tablet-dua.png'),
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
    file: path.join(OUT_TABLET, '04-tablet-salah.png'),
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
    file: path.join(OUT_TABLET, '05-tablet-arabic.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 905,
    kicker: 'ARABIC',
    headline: 'Fully at home <em>in Arabic</em>',
    sub: 'Right-to-left throughout, with Arabic numerals and the original sources',
    img: '../build/play-raw/tab/today-ar.png'
  },
  {
    file: path.join(OUT_TABLET, '06-tablet-ramadan.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 906,
    aura1: 'rgba(241,213,158,.24)',
    kicker: 'RAMAḌĀN',
    headline: 'Suḥūr, ifṭār <em>and your khatm</em>',
    sub: 'Ramaḍān mode starts on its own: fasts, tarāwīḥ, the Qurʾān by juzʾ and the last ten nights',
    img: '../build/play-raw/tab/month-ramadan.png'
  },

  /* foldable: opened 1:1, opened 4:3, closed 10:16, then two more */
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
    file: path.join(OUT_FOLD, '02-fold-open-dua.png'),
    kind: 'f43',
    day: true,
    layout: 'fold',
    seed: 952,
    kicker: 'FOLDABLES · OPEN',
    headline: 'The dial and <em>its hadith</em>, side by side',
    sub: 'Every time to make duʿāʾ today, with the narration behind it',
    img: '../build/play-raw/fold/answered-light.png'
  },
  {
    file: path.join(OUT_FOLD, '03-fold-closed.png'),
    kind: 'fout',
    layout: 'single-tall',
    seed: 953,
    aura1: 'rgba(241,213,158,.24)',
    aura2: 'rgba(72,188,162,.18)',
    kicker: 'FOLDABLES · CLOSED',
    headline: 'Folded, it&rsquo;s <em>just your phone</em>',
    sub: 'The cover screen gets the full app, floating reminder included',
    img: '../build/notch-qa/running.png'
  },
  {
    file: path.join(OUT_FOLD, '04-fold-learn.png'),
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
    file: path.join(OUT_FOLD, '05-fold-arabic.png'),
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
  await page.size(1080, 1920, 1);
  await page.send('Page.navigate', { url: htmlUrl });
  await page.wait(400);

  let curW = 1080,
    curH = 1920;
  for (const card of CARDS) {
    const [w, h] = SIZE[card.kind];
    if (w !== curW || h !== curH) {
      await page.size(w, h, 1);
      curW = w;
      curH = h;
      await page.wait(150);
    }
    await page.eval(`window.renderCard(${JSON.stringify(card)});1`);
    await page.eval(`(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(i => i.complete ? i.decode().catch(()=>{}) : new Promise(r => { i.onload = i.onerror = r; })));
      return 1;
    })()`);
    await page.wait(120);
    const shot = await page.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(card.file, Buffer.from(shot.result.data, 'base64'));
    console.log('wrote', path.relative(ROOT, card.file));
  }
};
