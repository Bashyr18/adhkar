/* Renders the launch images for social media, each with a QR code to the Play listing, and the QR code alone (for
   print and for the guide). The QR matrix comes from Python's qrcode (error correction H); tools/social.html draws it.
   Every advert is 4K: 2160 wide for posts and stories, 3840 wide for landscape. The app's screens come from
   `GS_4K=1 node tools/guide-shots.js` (dist/stills-4k).
   Usage: node tools/cdp.js tools/social.js dist/social */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const capture = require('./capture4k');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist', 'social');
const PLAY = 'https://play.google.com/store/apps/details?id=com.b3labs.adhkar';
const ICON = '../dist/play-assets/listing/play-icon-512.png';

const qr = JSON.parse(
  execFileSync(
    'python',
    [
      '-I',
      '-c',
      `import json,sys,qrcode
from qrcode.util import pattern_position
q=qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H,border=0)
q.add_data(sys.argv[1]);q.make(fit=True)
print(json.dumps({"m":[[1 if v else 0 for v in r] for r in q.get_matrix()],"al":pattern_position(q.version),"v":q.version}))`,
      PLAY
    ],
    { encoding: 'utf8' }
  )
);
qr.logo = 4;

const dev = (img, h, ratio, cls = '') => {
  const pad = cls ? 7 : 10;
  const w = Math.round((h - 2 * pad) * ratio + 2 * pad);
  return `<div class="dev ${cls}" style="width:${w}px;height:${h}px"><div class="scr"><img src="${img}" alt=""></div></div>`;
};
const G = 360 / 746; /* the app's phone screens */
const still = (f) => '../dist/stills-4k/' + f + '.webp';
const pc = (img, w) =>
  `<div class="pc" style="width:${w}px;height:${Math.round(((w - 18) * 10) / 16 + 18)}px"><div class="scr"><img src="${img}" alt=""></div></div>`;
const qrc = (px) => `<canvas class="qr" data-px="${px}"></canvas>`;

/* Google's own badge, unaltered, with at least a quarter of its height clear round it */
const badge = (h, ar) =>
  `<img src="promo/badges/google-play-${ar ? 'ar' : 'en'}.png" alt="${ar ? 'احصل عليه من Google Play' : 'Get it on Google Play'}" style="display:block;height:${h}px;width:auto">`;

const square = (ar) => {
  const s = ar ? 'right' : 'left',
    e = ar ? 'left' : 'right';
  const t = ar
    ? {
        k: 'متوفر الآن على Google Play',
        h: 'أذكار ومواقيت الصلاة والقبلة<br><em>في تطبيق واحد هادئ</em>',
        s: 'استمع إلى الأذكار، وتابع الصلاة القادمة من شاشتك الرئيسية.',
        l: 'امسح للتثبيت',
        f: 'بالعربية والإنجليزية'
      }
    : {
        k: 'Now on Google Play',
        h: 'Adhkār, prayer times and Qibla, <em>in one calm app</em>',
        s: 'Listen and repeat at your own pace. See the next prayer on your home screen.',
        l: 'Scan to install',
        f: 'English · العربية'
      };
  return `
    <div class="abs col" style="${s}:72px;top:84px;width:470px">
      <div class="kicker">${t.k}</div>
      <div class="headline" style="font-size:${ar ? 50 : 54}px;line-height:${ar ? 1.35 : 1.08}">${t.h}</div>
      <div class="sub" style="font-size:${ar ? 25 : 24}px">${t.s}</div>
    </div>
    <div class="abs row" style="${s}:72px;bottom:72px">
      <div class="qrbox">${qrc(210)}</div>
      <div class="col" style="gap:20px">
        <div class="lbl">${t.l}</div>
        ${badge(66, ar)}
        <div class="brand"><div><small>${t.f}</small></div></div>
      </div>
    </div>
    <div class="abs" style="${e}:80px;top:70px">${dev(still(ar ? 'ar/today' : 'dark/today'), 940, G)}</div>`;
};

const CARDS = [
  { file: '01-launch-square.png', w: 1080, h: 1080, seed: 11, html: square(false) },
  {
    file: '02-launch-portrait.png',
    w: 1080,
    h: 1350,
    seed: 22,
    aura2: 'rgba(164,141,242,.16)',
    html: `
    <div class="abs col center" style="left:80px;right:80px;top:64px">
      <div class="kicker">On Google Play</div>
      <div class="headline" style="font-size:60px">Your adhkār, <em>hands-free</em></div>
      <div class="sub" style="max-width:820px">It recites, waits while you say it, then moves to the next. Even with the screen off.</div>
    </div>
    <div class="abs row" style="left:0;right:0;top:326px;justify-content:center;gap:34px">
      <div style="transform:translateY(-14px) rotate(-1.5deg)">${dev(still('extra/handsfree'), 740, G)}</div>
      <div style="transform:translateY(14px) rotate(1.5deg)">${dev(still('light/today'), 740, G)}</div>
    </div>
    <div class="abs row" style="left:80px;right:80px;bottom:56px;justify-content:space-between">
      <div class="brand"><img src="${ICON}" alt=""><div><b>Adhkār</b><small>Morning · Evening · After prayer</small></div></div>
      <div class="row" style="gap:24px"><div class="col" style="gap:18px;align-items:flex-end"><div class="lbl">Scan to install</div>${badge(58)}</div>${qrc(190)}</div>
    </div>`
  },
  {
    file: '03-story.png',
    w: 1080,
    h: 1920,
    seed: 33,
    aura1: 'rgba(241,213,158,.22)',
    aura2: 'rgba(72,188,162,.16)',
    html: `
    <div class="abs col center" style="left:80px;right:80px;top:250px">
      <div class="kicker">Now on Google Play</div>
      <div class="headline" style="font-size:68px">A gentle reminder <em>over any app</em></div>
      <div class="sub" style="max-width:860px">It counts a set of 33 with you, then settles back out of the way</div>
    </div>
    <div class="abs" style="left:0;right:0;top:580px;display:flex;justify-content:center">${dev(still('extra/island'), 700, G)}</div>
    <div class="abs col center" style="left:0;right:0;top:1316px;gap:16px">
      ${qrc(250)}
      <div class="lbl">Scan to install</div>
      <div style="margin-top:14px">${badge(78)}</div>
    </div>`
  },
  {
    file: '04-link-landscape.png',
    w: 1200,
    h: 630,
    seed: 44,
    html: `
    <div class="abs col" style="left:60px;top:54px;width:470px;gap:16px">
      <div class="kicker" style="font-size:15px;padding:7px 16px">Now on Google Play</div>
      <div class="headline" style="font-size:44px">Daily adhkār and <em>prayer times</em></div>
    </div>
    <div class="abs row" style="left:60px;bottom:46px;gap:20px">
      ${qrc(150)}
      <div class="col" style="gap:14px">
        <div class="lbl" style="font-size:16px">Scan to install</div>
        ${badge(50)}
        <div class="brand"><div><small style="font-size:16px">English · العربية</small></div></div>
      </div>
    </div>
    <div class="abs row" style="right:60px;top:36px;gap:22px">
      <div style="transform:rotate(-1.5deg)">${dev(still('light/today'), 558, G, 'sm')}</div>
      <div style="transform:rotate(1.5deg)">${dev(still('extra/handsfree'), 558, G, 'sm')}</div>
    </div>`
  },
  {
    file: '05-qr-card.png',
    w: 1080,
    h: 1080,
    seed: 55,
    html: `
    <div class="abs col center" style="left:0;right:0;top:0;bottom:0;justify-content:center;gap:20px">
      <div class="brand"><img src="${ICON}" alt=""><div style="text-align:left"><b>Adhkār</b><small>Prayer &amp; remembrance</small></div></div>
      <div class="rule"></div>
      ${qrc(520)}
      <div class="lbl" style="font-size:22px">Scan to install · امسح للتثبيت</div>
      <div class="row" style="gap:24px;margin:4px 0">${badge(70)}${badge(70, true)}</div>
      <div class="chips"><span class="chip">Prayer times</span><span class="chip">Dhikr</span><span class="chip">English · العربية</span></div>
    </div>`
  },
  { file: '06-launch-square-ar.png', w: 1080, h: 1080, seed: 66, rtl: true, html: square(true) },
  /* the YouTube thumbnail, which Google Play also uses as the header of its web page: Play lays the title over the
     left half, so that half stays quiet and the phones sit to the right */
  {
    file: '07-youtube-thumbnail.png',
    w: 1280,
    h: 720,
    seed: 77,
    aura1: 'rgba(241,213,158,.14)',
    aura2: 'rgba(72,188,162,.16)',
    html: `
    <div class="abs row" style="right:90px;top:40px;gap:30px">
      <div style="transform:translateY(-10px) rotate(-2deg)">${dev(still('dark/today'), 640, G)}</div>
      <div style="transform:translateY(10px) rotate(2deg)">${dev(still('dark/answered'), 640, G)}</div>
    </div>`
  },
  {
    file: '08-ramadan.png',
    w: 1080,
    h: 1350,
    seed: 88,
    aura1: 'rgba(241,213,158,.2)',
    aura2: 'rgba(110,104,220,.24)',
    html: `
    <div class="abs col center" style="left:80px;right:80px;top:64px">
      <div class="kicker">Ramaḍān</div>
      <div class="headline" style="font-size:60px">Your fasts, tarāwīḥ <em>and khatm in one place</em></div>
      <div class="sub" style="max-width:820px">Suḥūr and ifṭār times, the last ten nights, and the fasts you still have to make up</div>
    </div>
    <div class="abs row" style="left:0;right:0;top:396px;justify-content:center;gap:34px">
      <div style="transform:translateY(-14px) rotate(-1.5deg)">${dev(still('ramadan/today'), 670, G)}</div>
      <div style="transform:translateY(14px) rotate(1.5deg)">${dev(still('ramadan/month-ten'), 670, G)}</div>
    </div>
    <div class="abs row" style="left:80px;right:80px;bottom:56px;justify-content:space-between">
      <div class="brand"><img src="${ICON}" alt=""><div><b>Adhkār</b><small>Free on Google Play</small></div></div>
      <div class="row" style="gap:24px"><div class="col" style="gap:18px;align-items:flex-end"><div class="lbl">Scan to install</div>${badge(58)}</div>${qrc(190)}</div>
    </div>`
  },
  {
    file: '09-phone-and-computer.png',
    w: 1280,
    h: 720,
    seed: 99,
    html: `
    <div class="abs col center" style="left:0;right:0;top:40px;gap:14px">
      <div class="headline" style="font-size:46px">On your phone <em>and your computer</em></div>
      <div class="sub" style="font-size:22px">Synced over your own Wi-Fi. No account.</div>
    </div>
    <div class="abs" style="left:64px;top:170px">${pc(still('desk/today'), 836)}</div>
    <div class="abs" style="right:76px;top:184px">${dev(still('dark/today'), 500, G, 'sm')}</div>`
  }
];

module.exports = async (page) => {
  fs.mkdirSync(OUT, { recursive: true });
  const url = 'file:///' + path.join(ROOT, 'tools', 'social.html').replace(/\\/g, '/').replace(/ /g, '%20');
  await page.size(1080, 1080, 1);
  await page.send('Page.navigate', { url });
  await page.wait(400);
  for (const card of CARDS) {
    /* 2160 across for square and upright, 3840 for wide */
    await page.size(card.w, card.h, card.w > card.h ? 3840 / card.w : 2160 / card.w);
    await page.wait(150);
    await page.eval(
      `document.fonts.load('600 20px "Plex Arabic"').then(() => document.fonts.load('400 20px "Plex Arabic"')).then(() => 1)`
    );
    await page.eval(`window.renderCard(${JSON.stringify({ ...card, qr, icon: ICON })})`);
    await page.eval(`(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(i => i.complete ? i.decode().catch(()=>{}) : new Promise(r => { i.onload = i.onerror = r; })));
      return 1;
    })()`);
    await page.wait(150);
    await capture(page, path.join(OUT, card.file), card.w, card.h);
    console.log('wrote', 'dist/social/' + card.file);
  }
  /* the code on its own, large, for print and the guide */
  await page.size(1024, 1024, 1);
  await page.eval(`(async () => {
    const el = document.getElementById('card');
    el.className = ''; el.style.width = el.style.height = '1024px'; el.style.background = '#f8f2e4';
    el.innerHTML = '<canvas class="qr" style="display:block"></canvas>';
    const icon = new Image(); icon.src = ${JSON.stringify(ICON)}; await icon.decode().catch(() => {});
    window.drawQR(el.firstChild, ${JSON.stringify(qr)}, 1024, icon);
    return 1;
  })()`);
  await page.wait(150);
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'qr-adhkar-play.png'), Buffer.from(shot.result.data, 'base64'));
  fs.writeFileSync(path.join(OUT, 'qr-matrix.json'), JSON.stringify(qr));
  console.log('wrote dist/social/qr-adhkar-play.png');
};
