/* Renders all Google Play Store showcase PNGs (8 phone 1080x1920 + 5 tablet 1920x1200) via tools/cdp.js.
   Every phone sits 100% whole inside the frame (zero bottom clipping, zero overlap, zero dead space),
   showcasing Night Mode, Day Mode, Day Mode Surat al-Kahf, full Arabic RTL, Wear OS & real widgets.
   Usage: node tools/cdp.js tools/play_shots.js dist/play-assets */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_PHONE = path.join(ROOT, 'dist', 'play-assets', 'phone');
const OUT_TABLET = path.join(ROOT, 'dist', 'play-assets', 'tablet');

const CARDS = [
  /* 8 Phone Showcase Cards (1080 x 1920) */
  {
    file: path.join(OUT_PHONE, '01-dhikr-island-today.png'),
    kind: 'phone',
    layout: 'single-tall',
    seed: 101,
    aura1: 'rgba(241,213,158,.24)',
    aura2: 'rgba(72,188,162,.18)',
    kicker: 'INTERACTIVE DHIKR ISLAND',
    headline: 'Remember Allah<br><em>without leaving your day</em>',
    sub: 'Starlight particle island over any app, auto-counting 33 at your pace',
    pills: ['Touch & shake particles', 'Tap to pause', 'Live prayer sky'],
    img: '../build/notch-qa/running.png'
  },
  {
    file: path.join(OUT_PHONE, '02-widgets.png'),
    kind: 'phone',
    layout: 'widgets',
    seed: 202,
    aura1: 'rgba(100,175,235,.22)',
    aura2: 'rgba(241,213,158,.20)',
    kicker: 'NEXT-GEN HOME WIDGETS',
    headline: 'Live prayers & dhikr<br><em>on your home screen</em>',
    sub: 'Compact orbital prayer pill, full timetable & adaptive Dhikr of the Day',
    pills: ['Live countdown', 'Active duʿāʾ window link'],
    img: '../build/notch-qa/next-prayer.png',
    img2: '../build/notch-qa/daily-widget.png'
  },
  {
    file: path.join(OUT_PHONE, '03-day-mode-reader.png'),
    kind: 'phone',
    day: true,
    layout: 'dual',
    seed: 303,
    kicker: 'DAY & NIGHT THEMES · ḤIṢN AL-MUSLIM',
    headline: 'Calm daylight reading<br><em>&amp; hands-free audio</em>',
    sub: 'Time-windowed adhkār, Madinah Muṣḥaf script, one-tap audio &amp; Ḥifẓ mode',
    pills: ['Day, Night & Auto', 'Repeat-after-me pauses', 'Graded hadith'],
    img: '../docs/guide/shots/light/today.webp',
    img2: '../docs/guide/shots/light/reader.webp'
  },
  {
    file: path.join(OUT_PHONE, '04-answered-dial.png'),
    kind: 'phone',
    layout: 'single',
    seed: 404,
    aura1: 'rgba(164,141,242,.26)',
    aura2: 'rgba(241,213,158,.20)',
    kicker: '24-HOUR CELESTIAL DIAL',
    headline: 'Every window when<br><em>duʿāʾ is answered</em>',
    sub: 'Mapped live for your city with authentic hadith &amp; private journal',
    pills: ['Last third of night', 'Between adhān & iqāmah', 'Friday hour'],
    img: '../docs/guide/shots/dark/answered.webp'
  },
  {
    file: path.join(OUT_PHONE, '05-salah-qibla.png'),
    kind: 'phone',
    layout: 'dual',
    seed: 505,
    aura1: 'rgba(127,224,187,.22)',
    aura2: 'rgba(241,213,158,.18)',
    kicker: '100% OFFLINE WORLDWIDE',
    headline: 'Ṣalāh, masjid iqāmah<br><em>&amp; haptic Qibla lock</em>',
    sub: '14 calculation methods, auto Do Not Disturb &amp; Sun Qibla fallback',
    pills: ['Fixed masjid iqāmah', 'Masjid an-Nabawī takbīr'],
    img: '../docs/guide/shots/light/salah.webp',
    img2: '../docs/guide/shots/dark/qibla.webp'
  },
  {
    file: path.join(OUT_PHONE, '06-learn-purification.png'),
    kind: 'phone',
    layout: 'dual',
    seed: 606,
    aura1: 'rgba(241,213,158,.20)',
    aura2: 'rgba(110,165,220,.20)',
    kicker: 'LEARN WITH EVIDENCE',
    headline: 'Prayer, Wuḍūʾ &amp; Ghusl<br><em>step by step</em>',
    sub: 'Every pillar, obligation &amp; sunnah from Fajr to Witr, plus quiz',
    pills: ['Illustrated Wuḍūʾ & Ghusl', 'Sujūd as-sahw quiz', 'Sisters’ mode'],
    img: '../docs/guide/shots/dark/learn-fajr.webp',
    img2: '../docs/guide/shots/dark/wudu.webp'
  },
  {
    file: path.join(OUT_PHONE, '07-kahf-ramadan-day.png'),
    kind: 'phone',
    day: true,
    layout: 'dual',
    seed: 707,
    kicker: 'FRIDAY & THE BLESSED MONTH',
    headline: 'Jumuʿah, Sūrat al-Kahf<br><em>&amp; Ramaḍān companion</em>',
    sub: 'Daylight Madinah Muṣḥaf al-Kahf with audio, suḥūr/ifṭār, tarāwīḥ &amp; khatm',
    pills: ['Mishary al-ʿAfāsī audio', '30-juzʾ khatm', 'Last 10 nights'],
    img: '../docs/guide/shots/friday/kahf-light.webp',
    img2: '../docs/guide/shots/ramadan/today-light.webp'
  },
  {
    file: path.join(OUT_PHONE, '08-arabic-wear-sync.png'),
    kind: 'phone',
    layout: 'everywhere',
    seed: 808,
    aura1: 'rgba(241,213,158,.22)',
    aura2: 'rgba(127,224,187,.18)',
    kicker: 'ARABIC RTL · WEAR OS · ZERO CLOUD',
    headline: 'Full Arabic interface,<br><em>Wear OS &amp; local sync</em>',
    sub: 'Native Arabic RTL across every screen, watch app &amp; encrypted Wi-Fi sync',
    pills: ['العربية RTL', 'Open source', 'No ads · No account'],
    wear: '../docs/guide/shots/watch/wear-trio.webp',
    img: '../docs/guide/shots/ar/today.webp',
    img2: '../docs/guide/shots/ar/answered.webp'
  },

  /* 5 Tablet / Foldable Landscape Showcase Cards (1920 x 1200) — Day, Night & Arabic variety */
  {
    file: path.join(OUT_TABLET, '01-tablet-today-day.png'),
    kind: 'tablet',
    day: true,
    layout: 'tablet',
    seed: 901,
    kicker: 'DAY MODE · TABLETS & FOLDABLES',
    headline: 'Your whole day in <em>balanced two-column clarity</em>',
    sub: 'Live prayer sky, time-windowed adhkār, reminders bell &amp; gentle progress',
    img: '../docs/guide/shots/desk/today-light.webp'
  },
  {
    file: path.join(OUT_TABLET, '02-tablet-answered.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 902,
    aura1: 'rgba(164,141,242,.26)',
    kicker: '24-HOUR CELESTIAL DIAL',
    headline: 'Every window of <em>answered duʿāʾ</em> for your city',
    sub: 'Tap or hover any window to read its authentic hadith and open your duʿāʾ journal',
    img: '../docs/guide/shots/desk/answered.webp'
  },
  {
    file: path.join(OUT_TABLET, '03-tablet-tracker-day.png'),
    kind: 'tablet',
    day: true,
    layout: 'tablet',
    seed: 903,
    kicker: 'DAY MODE · SUNNAH TASBĪḤ TRACKER',
    headline: 'Count on your fingers with a <em>calm paced ring</em>',
    sub: 'Daily Sunnah targets, 7-day remembrance chart &amp; zero public leaderboards',
    img: '../docs/guide/shots/desk/tracker-light.webp'
  },
  {
    file: path.join(OUT_TABLET, '04-tablet-arabic.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 904,
    aura1: 'rgba(127,224,187,.22)',
    kicker: 'FULL ARABIC RTL EXPERIENCE',
    headline: 'Every screen crafted natively in <em>العربية</em>',
    sub: 'Seamless right-to-left typography, Arabic hadith sources &amp; local encrypted sync',
    img: '../docs/guide/shots/desk/today-ar.webp'
  },
  {
    file: path.join(OUT_TABLET, '05-tablet-ramadan.png'),
    kind: 'tablet',
    layout: 'tablet',
    seed: 905,
    aura1: 'rgba(241,213,158,.24)',
    kicker: 'RAMAḌĀN COMPANION',
    headline: 'Suḥūr, ifṭār, tarāwīḥ &amp; <em>30-juzʾ Qurʾān khatm</em>',
    sub: 'Automatic Ramaḍān mode with daily fasting log, break days &amp; the last ten nights',
    img: '../docs/guide/shots/ramadan-desktop/month.webp'
  }
];

module.exports = async (page) => {
  fs.mkdirSync(OUT_PHONE, { recursive: true });
  fs.mkdirSync(OUT_TABLET, { recursive: true });
  const htmlUrl = 'file:///' + path.join(ROOT, 'tools', 'play_shots.html').replace(/\\/g, '/').replace(/ /g, '%20');
  await page.size(1080, 1920, 1);
  await page.send('Page.navigate', { url: htmlUrl });
  await page.wait(400);

  let curW = 1080,
    curH = 1920;
  for (const card of CARDS) {
    const w = card.kind === 'tablet' ? 1920 : 1080;
    const h = card.kind === 'tablet' ? 1200 : 1920;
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
