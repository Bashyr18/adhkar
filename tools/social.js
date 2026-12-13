/* Renders the launch images for social media, each with a QR code to the Play listing, and the QR code alone (for
   print and for the guide). The QR matrix comes from Python's qrcode (error correction H); tools/social.html draws it.
   Usage: node tools/cdp.js tools/social.js dist/social */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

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
const G = 720 / 1491; /* the guide's phone shots */
const R = 1080 / 2400; /* the floating reminder over the home screen */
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
        s: 'أذكار صحيحة بمصادرها، وتذكير عائم بالذكر، وودجت. مجاني، بلا إعلانات ولا حساب.',
        l: 'امسح للتثبيت',
        f: 'مجاني، بلا إعلانات'
      }
    : {
        k: 'Now on Google Play',
        h: 'Adhkār, prayer times and Qibla, <em>in one calm app</em>',
        s: 'Authentic adhkār with their sources, a floating dhikr reminder and widgets. Free, with no ads and no account.',
        l: 'Scan to install',
        f: 'Free, with no ads'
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
    <div class="abs" style="${e}:80px;top:70px">${dev(ar ? '../docs/guide/shots/ar/today.webp' : '../build/notch-qa/running.png', 940, ar ? G : R)}</div>`;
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
      <div class="kicker">Free on Google Play</div>
      <div class="headline" style="font-size:60px">Remember Allah <em>throughout your day</em></div>
      <div class="sub" style="max-width:860px">Morning and evening adhkār, prayer times, Qibla, and a gentle reminder over any app</div>
    </div>
    <div class="abs row" style="left:0;right:0;top:420px;justify-content:center;gap:34px">
      <div style="transform:translateY(-14px) rotate(-1.5deg)">${dev('../docs/guide/shots/dark/today.webp', 640, G)}</div>
      <div style="transform:translateY(14px) rotate(1.5deg)">${dev('../docs/guide/shots/dark/answered.webp', 640, G)}</div>
    </div>
    <div class="abs row" style="left:80px;right:80px;bottom:56px;justify-content:space-between">
      <div class="brand"><img src="${ICON}" alt=""><div><b>Adhkār</b><small>Free · no ads · no account</small></div></div>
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
    <div class="abs" style="left:0;right:0;top:580px;display:flex;justify-content:center">${dev('../build/notch-qa/running.png', 700, R)}</div>
    <div class="abs col center" style="left:0;right:0;top:1316px;gap:16px">
      ${qrc(250)}
      <div class="lbl">Scan to install · free, no ads</div>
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
      <div class="headline" style="font-size:44px">Daily adhkār and prayer times, <em>free and private</em></div>
    </div>
    <div class="abs row" style="left:60px;bottom:46px;gap:20px">
      ${qrc(150)}
      <div class="col" style="gap:14px">
        <div class="lbl" style="font-size:16px">Scan to install</div>
        ${badge(50)}
        <div class="brand"><div><small style="font-size:16px">No ads · no account · open source</small></div></div>
      </div>
    </div>
    <div class="abs row" style="right:60px;top:36px;gap:22px">
      <div style="transform:rotate(-1.5deg)">${dev('../docs/guide/shots/light/today.webp', 558, G, 'sm')}</div>
      <div style="transform:rotate(1.5deg)">${dev('../docs/guide/shots/dark/answered.webp', 558, G, 'sm')}</div>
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
      <div class="chips"><span class="chip">Free</span><span class="chip">No ads</span><span class="chip">No account</span><span class="chip">English · العربية</span></div>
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
      <div style="transform:translateY(-10px) rotate(-2deg)">${dev('../build/notch-qa/running.png', 640, R)}</div>
      <div style="transform:translateY(10px) rotate(2deg)">${dev('../docs/guide/shots/dark/answered.webp', 640, G)}</div>
    </div>`
  }
];

module.exports = async (page) => {
  fs.mkdirSync(OUT, { recursive: true });
  const url = 'file:///' + path.join(ROOT, 'tools', 'social.html').replace(/\\/g, '/').replace(/ /g, '%20');
  await page.size(1080, 1080, 1);
  await page.send('Page.navigate', { url });
  await page.wait(400);
  for (const card of CARDS) {
    await page.size(card.w, card.h, 1);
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
    const shot = await page.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, card.file), Buffer.from(shot.result.data, 'base64'));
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
