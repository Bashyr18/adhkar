/* The adverts for social media, in English and Arabic: the film's own lands (dist/lands, frames of The Field at 4K), the
   app's own screens on devices, a sentence, and a QR code to the Play listing. Every one is 4K: 2160 wide for posts and
   stories, 3840 for wide ones. The QR matrix comes from Python's qrcode (error correction H); tools/social.html draws it.
   The screens first:  GS_4K=1 node tools/guide-shots.js ad ad-ar ad-light ad-ar-light ad-her ad-her-ar ad-ramadan
                       ad-ramadan-ar ad-tab ad-tab-ar ad-desk ad-desk-ar
   Usage: [ONLY=01,05,qr] [HALF=1] node tools/cdp.js tools/social.js dist/social PORT */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const capture = require('./capture4k');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[3] || path.join(ROOT, 'dist', 'social'));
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

const land = (name, at, zoom, from) => ({ src: `../dist/lands/${name}.jpg`, at, zoom, from });
const wall = (name, size) => `../dist/wallpapers-8k/${size}/${name}.jpg`;
const still = (f) => `../dist/stills-4k/ad/${f}.webp`;
const SIGNS =
  '<svg viewBox="0 0 62 20" fill="currentColor"><path d="M14 4.2c4.300 0 8.200 1.700 11 4.500L14 20 3 8.700C5.800 5.900 9.700 4.200 14 4.200z"/><rect x="34" y="4.500" width="24" height="13" rx="4"/><rect x="59" y="8.500" width="2.400" height="5" rx="1.200"/></svg>';
/* a phone `w` wide, with the hour on it */
const phone = (img, w, time, style = '') =>
  `<div class="dev" style="--w:${w}px;width:${w}px;${style}"><i class="key" style="top:24%;height:12%"></i><i class="key" style="top:39%;height:7%"></i><div class="rim"><div class="scr">${time ? `<div class="bar"><span>${time}</span>${SIGNS}</div>` : ''}<i class="cam"></i><img src="${img}" alt="${time ? '' : 'wall'}" ${time ? '' : 'style="aspect-ratio:360/778;object-fit:cover"'}></div></div></div>`;
const slab = (kind, img, w, style = '', at = '50% 0') =>
  `<div class="dev ${kind}" style="--w:${w}px;width:${w}px;${style}"><div class="rim"><div class="scr"><img src="${img}" alt="" style="aspect-ratio:16/10;object-fit:cover;object-position:${at}"></div></div></div>`;
const watch = (img, w, style = '') =>
  `<div class="watch" style="--w:${w}px;${style}"><div class="band"></div><i class="crown"></i><div class="case"><div class="face"><img src="${img}" alt=""></div></div></div>`;
const set = (style, inner) => `<div class="set" style="${style}">${inner}</div>`;

/* Google's own badge, unaltered, with at least a quarter of its height clear round it */
const badge = (h, ar) =>
  `<img src="promo/badges/google-play-${ar ? 'ar' : 'en'}.png" alt="" style="display:block;height:${h}px;width:auto">`;
const code = (px) => `<canvas class="qr" data-px="${px}" style="border-radius:${Math.round(px * 0.1)}px"></canvas>`;
const GET = (ar) => (ar ? 'حمّل تطبيق <b>أذكار</b>' : 'Get the <b>Adhkār</b> app');
const foot = (ar, px, style) =>
  `<div class="abs foot" style="${style}">${code(px)}<div class="g"><div class="get" style="font-size:${Math.round(px * 0.19)}px">${GET(ar)}</div>${badge(Math.round(px * 0.4), ar)}</div></div>`;
const say = (h, s, style, big, small) =>
  `<div class="abs" style="${style}"><div class="say" style="font-size:${big}px">${h}</div>${s ? `<div class="sub" style="font-size:${small}px">${s}</div>` : ''}</div>`;

/* one upright card: a sentence above, two phones in the land, the code at the foot */
const pair = (ar, t, back, front, one) => {
  const L = ar ? 'right' : 'left',
    R = ar ? 'left' : 'right',
    k = ar ? -1 : 1;
  return (
    say(
      t[0],
      t[1],
      `left:60px;right:60px;top:${one ? 88 : 70}px;text-align:center`,
      (ar ? 62 : 68) + (one || 0),
      one ? 31 : 28
    ) +
    set(
      `${L}:150px;top:358px`,
      phone(back[0], 372, back[1], `transform:rotateY(${k * 15}deg) rotateZ(${k * -2}deg);transform-origin:50% 100%`)
    ) +
    set(
      `${R}:150px;top:318px`,
      phone(
        front[0],
        400,
        front[1],
        `transform:rotateY(${k * -11}deg) rotateZ(${k * 1.5}deg);transform-origin:50% 100%`
      )
    ) +
    foot(ar, 150, `left:0;right:0;justify-content:center;bottom:40px`)
  );
};
const DUSK =
  'linear-gradient(180deg,rgba(12,14,40,.5) 0%,rgba(12,14,40,.12) 34%,rgba(12,14,40,0) 55%,rgba(8,10,28,.62) 100%)';
const T = {
  '01-launch-square': {
    en: ['Your whole day,<br>in one place', 'Prayer times, adhkār and the whole Qurʾān. Free, with no ads.'],
    ar: ['يومك كلُّه في مكان واحد', 'مواقيت الصلاة والأذكار والقرآن كاملًا. مجانًا وبلا إعلانات.']
  },
  '02-prayer-and-adhkar': {
    en: ['The next prayer, and what to say now', 'Hear each dhikr, say it, and see where it comes from'],
    ar: ['الصلاة القادمة، وما تقوله الآن', 'استمع إلى الذكر وردِّده، واعرف مصدره']
  },
  '03-story': {
    en: ['Your whole day, in one place', 'Free, with no ads'],
    ar: ['يومك كلُّه في مكان واحد', 'مجانًا وبلا إعلانات']
  },
  '04-every-screen': {
    en: ['On every screen', 'Phone, tablet, computer and watch'],
    ar: ['على كل شاشة', 'الهاتف واللوحي والحاسوب والساعة']
  },
  '05-quran': {
    en: ['The whole Qurʾān, to read, hear and keep', 'Find any verse by a few words of it'],
    ar: ['القرآن كاملًا، قراءةً واستماعًا وحفظًا', 'واعثر على أي آية ببضع كلمات منها']
  },
  '06-sisters': {
    en: ['For our sisters, clear answers', 'Ṣalāh, fasting and purity, each with its source'],
    ar: ['لأخواتنا، إجابات واضحة', 'الصلاة والصيام والطهارة، وكلٌّ بمصدره']
  },
  '07-step-by-step': {
    en: ['Learn it, step by step', 'Wuḍūʾ, ghusl and ṣalāh, as the Prophet ﷺ taught'],
    ar: ['تعلَّمها خطوةً بخطوة', 'الوضوء والغسل والصلاة كما علَّمها النبي ﷺ']
  },
  '08-wallpapers': {
    en: ['Quiet wallpapers, in 8K', 'For your phone, tablet and computer'],
    ar: ['خلفيات هادئة بدقة 8K', 'للهاتف واللوحي والحاسوب']
  },
  '09-ramadan': {
    en: ['Ramaḍān, night by night', 'Suḥūr, ifṭār, tarāwīḥ and your khatm'],
    ar: ['رمضان، ليلةً بليلة', 'السحور والإفطار والتراويح والختمة']
  },
  '10-qr-card': { en: ['', ''], ar: ['', ''] }
};
const card = (id, ar) => {
  const t = T[id][ar ? 'ar' : 'en'],
    s = ar ? '-ar' : '',
    L = ar ? 'right' : 'left',
    R = ar ? 'left' : 'right',
    k = ar ? -1 : 1,
    TALL = { w: 1080, h: 1350 };
  switch (id.slice(0, 2)) {
    case '01':
      return {
        w: 1080,
        h: 1080,
        land: land('lahore', ar ? '60% 50%' : '52% 50%'),
        veil: `linear-gradient(${ar ? 270 : 90}deg,rgba(24,14,44,.66) 0%,rgba(24,14,44,.34) 48%,rgba(24,14,44,0) 78%),linear-gradient(0deg,rgba(14,10,30,.5),rgba(14,10,30,0) 40%)`,
        html:
          say(t[0], t[1], `${L}:66px;top:96px;width:500px`, ar ? 60 : 63, 28) +
          foot(ar, 160, `${L}:66px;bottom:70px`) +
          set(
            `${R}:74px;top:76px`,
            phone(still('today' + s), 428, '5:24', `transform:rotateY(${k * -9}deg) rotateZ(${k}deg)`)
          )
      };
    case '02':
      return {
        ...TALL,
        land: land('zanzibar', '56% 50%'),
        veil: DUSK,
        html: pair(ar, t, [still('reader' + s), '5:26'], [still('salah' + s), '5:24'])
      };
    case '03':
      return {
        w: 1080,
        h: 1920,
        land: { src: wall('Earth', 'Phone 4320x9600'), at: '50% 78%' },
        veil: 'linear-gradient(180deg,rgba(6,8,30,0) 70%,rgba(4,6,20,.6) 88%)',
        html:
          say(t[0], t[1], 'left:90px;right:90px;top:240px;text-align:center', ar ? 74 : 82, 34) +
          set('left:310px;top:524px', phone(still('today' + s), 460, '5:24')) +
          foot(ar, 196, 'left:0;right:0;justify-content:center;bottom:176px')
      };
    case '04':
      return {
        w: 1200,
        h: 630,
        land: land('fez', '50% 100%'),
        veil: `linear-gradient(${ar ? 270 : 90}deg,rgba(24,14,44,.62) 0%,rgba(24,14,44,.2) 42%,rgba(24,14,44,0) 65%)`,
        html:
          say(t[0], t[1], `${L}:54px;top:60px;width:320px`, ar ? 50 : 56, 22) +
          foot(ar, 112, `${L}:54px;bottom:50px`) +
          set(`${R}:118px;top:44px`, slab('pc', still('today-desk' + s), 640, `transform:rotateY(${k * -5}deg)`)) +
          set(`${R}:418px;top:336px`, slab('tab', still('today-tab' + s), 356, `transform:rotateY(${k * 9}deg)`)) +
          set(`${R}:44px;top:156px`, phone(still('today' + s), 202, '5:24', `transform:rotateY(${k * -9}deg)`)) +
          set(`${R}:263px;top:352px`, watch(`../docs/guide/shots/watch/wear-tasbih${s}.webp`, 138))
      };
    case '05':
      return {
        ...TALL,
        land: land('java-still', '40% 50%'),
        veil: DUSK,
        html: pair(ar, t, [still('quran' + s), '5:26'], [still(`qpage${s}-light`), '5:27'])
      };
    case '06':
      return {
        ...TALL,
        ink: true,
        land: land('mist', '50% 50%'),
        veil: 'linear-gradient(180deg,rgba(255,232,226,.55),rgba(255,232,226,.18) 40%,rgba(255,236,230,.3))',
        html: pair(ar, t, [still('women-ramadan' + s), '5:25'], [still('women' + s), '5:24'], 1)
      };
    case '07':
      return {
        ...TALL,
        ink: true,
        land: land('timbuktu', '64% 50%'),
        veil: 'linear-gradient(180deg,rgba(250,240,222,.6),rgba(250,240,222,.2) 34%,rgba(250,240,222,.05) 60%,rgba(250,238,218,.62) 92%)',
        html: pair(ar, t, [still(`learn-fajr${s}-light`), '10:12'], [still(`wudu${s}-light`), '10:10'], 12)
      };
    case '08':
      return {
        ...TALL,
        land: land('north', '66% 50%'),
        veil: DUSK,
        html:
          say(t[0], t[1], 'left:70px;right:70px;top:80px;text-align:center', ar ? 66 : 74, 29) +
          set(
            `${L}:176px;top:346px`,
            slab('pc', wall('Fajr', 'Desktop 7680x4320'), 800, `transform:rotateY(${k * -6}deg)`)
          ) +
          set(
            `${L}:70px;top:690px`,
            slab('tab', wall('Full moon', 'Tablet 6400x6400'), 520, `transform:rotateY(${k * 9}deg)`, '50% 56%')
          ) +
          set(
            `${R}:80px;top:540px`,
            phone(wall('Sahel', 'Phone 4320x9600'), 262, '', `transform:rotateY(${k * -11}deg)`)
          ) +
          foot(ar, 150, 'left:0;right:0;justify-content:center;bottom:40px')
      };
    case '09':
      return {
        ...TALL,
        land: land('lanterns', '50% 50%'),
        veil: DUSK,
        html: pair(ar, t, [still('fasts' + s), '6:01'], [still('ramadan-today' + s), '6:02'], 8)
      };
    default:
      return {
        w: 1080,
        h: 1080,
        land: land('java-night', '70% 50%'),
        veil: 'rgba(8,10,30,.18)',
        html: `<div class="abs leaf" style="left:170px;right:170px;top:90px;bottom:90px;padding:52px 0 50px;justify-content:space-between">
          <div class="get" style="font-size:44px;text-shadow:none;font-weight:600">${ar ? 'حمّل تطبيق <b style="color:#8a5c18">أذكار</b>' : 'Get the <b style="color:#8a5c18">Adhkār</b> app'}</div>
          ${code(650)}
          <div style="display:flex;gap:26px">${badge(66, ar)}${badge(66, !ar)}</div></div>`
      };
  }
};

module.exports = async (page) => {
  /* from a server of its own: a page opened as a file may not read the colours of its own pictures */
  const port = 5200 + ((+process.argv[4] || 0) % 100),
    server = await require('./serve')(ROOT, port),
    url = `http://localhost:${port}/tools/social.html`;
  const only = (process.env.ONLY || '').split(',').filter(Boolean),
    half = process.env.HALF ? 0.5 : 1;
  await page.size(1080, 1080, 1);
  await page.send('Page.navigate', { url });
  await page.wait(600);
  await page.eval(
    `Promise.all(['400','600','700'].map(w=>document.fonts.load(w+' 20px "Plex Arabic"','أ')).concat(document.fonts.load('700 20px Quicksand','Aā'))).then(()=>1)`
  );
  for (const id of Object.keys(T)) {
    if (only.length && !only.includes(id.slice(0, 2))) continue;
    for (const ar of [false, true]) {
      const c = card(id, ar),
        dir = path.join(OUT, ar ? 'Arabic' : 'English');
      fs.mkdirSync(dir, { recursive: true });
      const zoom = (half * (c.w > c.h ? 3840 : 2160)) / c.w,
        W = Math.round(c.w * zoom),
        H = Math.round(c.h * zoom);
      await page.size(W, H, 1);
      await page.eval(`window.renderCard(${JSON.stringify({ ...c, zoom, rtl: ar, qr, icon: ICON })})`);
      await page.eval('document.fonts.ready.then(()=>1)');
      await page.wait(250);
      const f = path.join(dir, id + '.png');
      await capture(page, f, W, H);
      console.log('wrote', path.relative(ROOT, f));
    }
  }
  if (only.length && !only.includes('qr')) return server.close();
  /* the code on its own, large, for print and the guide */
  await page.size(1024, 1024, 1);
  await page.eval(`(async () => {
    const el = document.getElementById('card');
    el.className = ''; el.style.zoom = window.cardZoom = 1; el.style.width = el.style.height = '1024px'; el.style.background = '#f8f2e4';
    el.innerHTML = '<canvas class="qr" style="display:block;box-shadow:none"></canvas>';
    const icon = new Image(); icon.src = ${JSON.stringify(ICON)}; await icon.decode();
    window.drawQR(el.firstChild, ${JSON.stringify(qr)}, 1024, icon);
    return 1;
  })()`);
  await page.wait(150);
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'qr-adhkar-play.png'), Buffer.from(shot.result.data, 'base64'));
  server.close();
};
