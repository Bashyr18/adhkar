/* Generates crisp, authentic 2x WebP product visuals of the new v14.x native companion builds:
     - docs/guide/shots/watch/wear-trio.webp        (3 Wear OS circular OLED faces: Prayer, Tasbīḥ, Qibla)
     - docs/guide/shots/watch/apple-watch-trio.webp (3 Apple Watch curved OLED faces: Prayer, Tasbīḥ, Qibla)
     - docs/guide/shots/watch/ios-widgets.webp      (iOS Home Widgets, Lock Screen gauges & Dynamic Island)
     - Individual high-res face images (wear-prayer/tasbih/qibla.webp, aw-prayer/tasbih/qibla.webp) for promo films.
   Usage: node tools/watch-shots.js */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'guide', 'shots', 'watch');
const TMP = path.join(ROOT, 'build', 'watch-shots');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const FONTS = path.join(ROOT, 'docs', 'guide', 'fonts').replace(/\\/g, '/').replace(/ /g, '%20');

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
@font-face{font-family:'Quicksand';font-weight:400 700;src:url('file:///${FONTS}/Quicksand-400-700-latin.woff2') format('woff2');unicode-range:U+0000-00FF,U+2000-206F;}
@font-face{font-family:'Quicksand';font-weight:400 700;src:url('file:///${FONTS}/Quicksand-400-700-latin-ext.woff2') format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02FF,U+1E00-1EFF;}
@font-face{font-family:'Amiri';font-weight:400 700;src:url('file:///${FONTS}/Amiri-400-arabic.woff2') format('woff2');}
*{box-sizing:border-box;margin:0;padding:0;}
body{background:#07080d;color:#f5f0e7;font-family:'Quicksand',system-ui,sans-serif;display:flex;flex-direction:column;gap:48px;padding:48px;}
.card{width:1280px;height:520px;border-radius:36px;background:radial-gradient(75% 70% at 50% 30%,#151929,#07080d 78%);border:1px solid rgba(241,213,158,.18);display:flex;align-items:center;justify-content:space-evenly;padding:36px 40px;position:relative;overflow:hidden;}
.card::before{content:'';position:absolute;inset:0;background:radial-gradient(45% 45% at 50% 10%,rgba(241,213,158,.08),transparent 70%);pointer-events:none;}
.w-col{display:flex;flex-direction:column;align-items:center;gap:16px;z-index:1;}
.w-cap{font-size:15px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:rgba(241,213,158,.86);}
/* Wear OS circular titanium bezel */
.wear-shell{width:340px;height:340px;border-radius:50%;padding:14px;background:linear-gradient(145deg,#3b404d,#12141b 45%,#2a2e38);box-shadow:0 30px 70px -20px rgba(0,0,0,.95),0 0 0 2px rgba(255,255,255,.1) inset;position:relative;}
.wear-shell::after{content:'';position:absolute;right:-8px;top:50%;transform:translateY(-50%);width:9px;height:48px;border-radius:0 6px 6px 0;background:linear-gradient(180deg,#5b6172,#1f222a,#484d5b);}
.wear-face{width:100%;height:100%;border-radius:50%;background:#000;position:relative;overflow:hidden;display:grid;place-items:center;}
/* Apple Watch curved OLED chassis */
.aw-shell{width:316px;height:372px;border-radius:74px;padding:14px;background:linear-gradient(155deg,#3e4350,#111319 42%,#282c36);box-shadow:0 30px 70px -20px rgba(0,0,0,.95),0 0 0 2px rgba(255,255,255,.11) inset;position:relative;}
.aw-shell::after{content:'';position:absolute;right:-9px;top:96px;width:10px;height:66px;border-radius:0 7px 7px 0;background:linear-gradient(180deg,#646a7b,#20232b,#4e5463);}
.aw-face{width:100%;height:100%;border-radius:60px;background:#000;position:relative;overflow:hidden;display:grid;place-items:center;}
.face-svg{position:absolute;inset:0;width:100%;height:100%;}
.face-txt{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;}
.city{font-size:16px;font-weight:600;color:rgba(245,240,231,.6);}
.pname{font-size:32px;font-weight:700;color:#f1d59e;margin-top:2px;}
.cd{font-size:40px;font-weight:700;color:#f5f0e7;font-variant-numeric:tabular-nums;line-height:1.05;margin-top:2px;}
.tm{font-size:17px;font-weight:600;color:rgba(245,240,231,.72);margin-top:2px;}
.mark{font-size:14px;font-weight:700;color:#7fe0bb;margin-top:10px;}
.dots{display:flex;gap:12px;margin-top:8px;}
.dots i{width:11px;height:11px;border-radius:50%;background:rgba(245,240,231,.24);display:block;}
.dots i.on{background:#7fe0bb;box-shadow:0 0 10px rgba(127,224,187,.55);}
.ar-p{font-family:'Amiri',serif;font-size:34px;color:#f1d59e;line-height:1.3;}
.cnt{font-size:74px;font-weight:700;color:#f5f0e7;line-height:1;font-variant-numeric:tabular-nums;}
.tr-s{font-size:16px;font-weight:600;color:rgba(245,240,231,.72);margin-top:4px;}
.hint{font-size:13px;color:rgba(245,240,231,.45);margin-top:8px;}
.q-lbl{font-size:24px;font-weight:700;color:#7fe0bb;}
.q-deg{font-size:38px;font-weight:700;color:#f5f0e7;margin-top:2px;}
/* iOS Widgets & Dynamic Island showcase */
.ios-card{width:1280px;height:560px;border-radius:36px;background:radial-gradient(75% 70% at 50% 25%,#181e34,#07080d 78%);border:1px solid rgba(241,213,158,.18);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:34px 48px;}
.di-pill{width:540px;height:78px;border-radius:42px;background:#020305;border:1.5px solid rgba(241,213,158,.32);box-shadow:0 24px 60px -15px rgba(0,0,0,.9),0 0 36px -12px rgba(241,213,158,.28);display:flex;align-items:center;justify-content:space-between;padding:0 28px;}
.di-l{display:flex;align-items:center;gap:14px;}
.di-ic{width:40px;height:40px;border-radius:50%;background:rgba(241,213,158,.14);display:grid;place-items:center;color:#f1d59e;font-size:20px;}
.di-t b{display:block;font-size:18px;color:#f1d59e;}
.di-t span{font-size:13px;color:rgba(245,240,231,.7);}
.di-cd{font-size:28px;font-weight:700;color:#f5f0e7;font-variant-numeric:tabular-nums;}
.w-row{display:flex;align-items:stretch;gap:28px;}
.w-med{width:540px;height:248px;border-radius:36px;background:linear-gradient(155deg,#111526,#0b0d16);border:1.5px solid rgba(241,213,158,.24);box-shadow:0 26px 60px -24px rgba(0,0,0,.9);padding:24px 26px;display:flex;flex-direction:column;}
.w-sm{width:248px;height:248px;border-radius:36px;background:linear-gradient(155deg,#111526,#0b0d16);border:1.5px solid rgba(241,213,158,.24);box-shadow:0 26px 60px -24px rgba(0,0,0,.9);padding:22px;display:flex;flex-direction:column;}
.w-lock{width:290px;height:248px;border-radius:36px;background:linear-gradient(155deg,rgba(255,255,255,.07),rgba(255,255,255,.02));border:1.5px solid rgba(255,255,255,.14);padding:22px;display:flex;flex-direction:column;justify-content:space-between;}
.w-top{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;letter-spacing:.12em;color:rgba(241,213,158,.86);}
.w-top span{letter-spacing:0;color:rgba(245,240,231,.65);}
.w-mid{display:flex;align-items:baseline;justify-content:space-between;margin-top:10px;}
.w-mid h2{font-size:36px;font-weight:700;color:#fff;}
.w-mid .t{font-size:20px;font-weight:700;color:#f1d59e;font-variant-numeric:tabular-nums;}
.w-mid .t small{color:rgba(245,240,231,.7);font-size:17px;margin-left:6px;}
.w-5{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:auto;padding-top:16px;border-top:1px solid rgba(245,240,231,.1);}
.w-5 div{display:flex;flex-direction:column;align-items:center;gap:4px;}
.w-5 span{font-size:12px;font-weight:600;color:rgba(245,240,231,.62);}
.w-5 b{font-size:14px;font-variant-numeric:tabular-nums;color:rgba(245,240,231,.86);}
.w-5 .nx span,.w-5 .nx b{color:#f1d59e;}
.w-5 i{width:7px;height:7px;border-radius:50%;background:rgba(245,240,231,.2);}
.w-5 i.ok{background:#7fe0bb;}
.w-5 i.nx{background:#f1d59e;}
.lk-row{display:flex;align-items:center;gap:18px;}
.lk-circ{width:74px;height:74px;position:relative;display:grid;place-items:center;}
.lk-circ b{font-size:15px;font-variant-numeric:tabular-nums;}
.lk-rect b{display:block;font-size:20px;color:#fff;}
.lk-rect span{font-size:15px;color:rgba(245,240,231,.72);font-variant-numeric:tabular-nums;}
.lk-in{padding:12px 16px;border-radius:16px;background:rgba(255,255,255,.07);font-size:15px;font-weight:700;color:#f5f0e7;text-align:center;}
</style>
</head>
<body>

<div class="card" id="wear-trio">
  <div class="w-col">
    <div class="wear-shell" id="wear-prayer"><div class="wear-face">
      <svg class="face-svg" viewBox="0 0 312 312">
        <circle cx="156" cy="156" r="142" fill="none" stroke="rgba(241,213,158,.18)" stroke-width="11"/>
        <circle cx="156" cy="156" r="142" fill="none" stroke="#f1d59e" stroke-width="11" stroke-linecap="round" stroke-dasharray="892" stroke-dashoffset="268" transform="rotate(-90 156 156)"/>
        <g id="wt1"></g>
      </svg>
      <div class="face-txt">
        <div class="city">Makkah</div>
        <div class="pname">Maghrib</div>
        <div class="cd">42m</div>
        <div class="tm">6:21 pm</div>
        <div class="mark">✓ ʿAṣr</div>
        <div class="dots"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i></div>
      </div>
    </div></div>
    <div class="w-cap">Prayer Arc</div>
  </div>
  <div class="w-col">
    <div class="wear-shell" id="wear-tasbih"><div class="wear-face">
      <svg class="face-svg" viewBox="0 0 312 312">
        <circle cx="156" cy="156" r="142" fill="none" stroke="rgba(241,213,158,.18)" stroke-width="11"/>
        <circle cx="156" cy="156" r="142" fill="none" stroke="#f1d59e" stroke-width="11" stroke-linecap="round" stroke-dasharray="892" stroke-dashoffset="210" transform="rotate(-90 156 156)"/>
        <g id="wt2"></g>
      </svg>
      <div class="face-txt">
        <div class="ar-p" lang="ar" dir="rtl">سُبْحَانَ اللَّهِ</div>
        <div class="cnt">25</div>
        <div class="tr-s">Subḥānallāh · 33</div>
        <div class="hint">Tap / crown · hold reset</div>
      </div>
    </div></div>
    <div class="w-cap">Rotary Tasbīḥ</div>
  </div>
  <div class="w-col">
    <div class="wear-shell" id="wear-qibla"><div class="wear-face">
      <svg class="face-svg" viewBox="0 0 312 312">
        <circle cx="156" cy="156" r="142" fill="none" stroke="rgba(127,224,187,.24)" stroke-width="11"/>
        <circle cx="156" cy="156" r="142" fill="none" stroke="#7fe0bb" stroke-width="11" stroke-linecap="round"/>
        <polygon points="156,28 138,72 174,72" fill="#7fe0bb"/>
        <text x="236" y="76" font-size="16" font-weight="700" fill="rgba(233,138,138,.78)" text-anchor="middle">N</text>
      </svg>
      <div class="face-txt">
        <div class="q-lbl">Facing Qibla</div>
        <div class="q-deg">63°</div>
        <div class="city" style="margin-top:6px">Lagos · True North</div>
      </div>
    </div></div>
    <div class="w-cap">Wrist Qibla</div>
  </div>
</div>

<div class="card" id="apple-watch-trio">
  <div class="w-col">
    <div class="aw-shell" id="aw-prayer"><div class="aw-face">
      <svg class="face-svg" viewBox="0 0 288 344">
        <circle cx="144" cy="172" r="126" fill="none" stroke="rgba(241,213,158,.18)" stroke-width="10"/>
        <circle cx="144" cy="172" r="126" fill="none" stroke="#f1d59e" stroke-width="10" stroke-linecap="round" stroke-dasharray="792" stroke-dashoffset="220" transform="rotate(-90 144 172)"/>
      </svg>
      <div class="face-txt">
        <div class="city">London</div>
        <div class="pname">ʿAṣr</div>
        <div class="cd">1:14:08</div>
        <div class="tm">3:48 pm</div>
        <div class="mark">✓ Dhuhr</div>
        <div class="dots"><i class="on"></i><i class="on"></i><i></i><i></i><i></i></div>
      </div>
    </div></div>
    <div class="w-cap">Apple Watch · Prayer</div>
  </div>
  <div class="w-col">
    <div class="aw-shell" id="aw-tasbih"><div class="aw-face">
      <svg class="face-svg" viewBox="0 0 288 344">
        <circle cx="144" cy="172" r="126" fill="none" stroke="rgba(241,213,158,.18)" stroke-width="10"/>
        <circle cx="144" cy="172" r="126" fill="none" stroke="#f1d59e" stroke-width="10" stroke-linecap="round" stroke-dasharray="792" stroke-dashoffset="0" transform="rotate(-90 144 172)"/>
      </svg>
      <div class="face-txt">
        <div class="ar-p" lang="ar" dir="rtl">الْحَمْدُ لِلَّهِ</div>
        <div class="cnt">33</div>
        <div class="tr-s">Alḥamdulillāh · 33</div>
        <div class="hint">Digital Crown · tap</div>
      </div>
    </div></div>
    <div class="w-cap">Digital Crown Tasbīḥ</div>
  </div>
  <div class="w-col">
    <div class="aw-shell" id="aw-qibla"><div class="aw-face">
      <svg class="face-svg" viewBox="0 0 288 344">
        <circle cx="144" cy="172" r="126" fill="none" stroke="#7fe0bb" stroke-width="9"/>
        <polygon points="144,58 128,96 160,96" fill="#7fe0bb"/>
      </svg>
      <div class="face-txt">
        <div class="q-lbl">Facing Qibla</div>
        <div class="q-deg">119°</div>
        <div class="city" style="margin-top:6px">London</div>
      </div>
    </div></div>
    <div class="w-cap">Wrist Qibla</div>
  </div>
</div>

<div class="ios-card" id="ios-widgets">
  <div class="di-pill">
    <div class="di-l">
      <div class="di-ic">✦</div>
      <div class="di-t"><b>Maghrib · Iqāmah</b><span>Masjid al-Nūr · Between adhān and iqāmah</span></div>
    </div>
    <div class="di-cd">11:42</div>
  </div>
  <div class="w-row">
    <div class="w-med">
      <div class="w-top">NEXT PRAYER<span>Masjid al-Nūr · Lagos</span></div>
      <div class="w-mid"><h2>Maghrib</h2><div class="t">6:21 pm<small>· 42m</small></div></div>
      <div class="w-5">
        <div><span>Fajr</span><b>5:24</b><i class="ok"></i></div>
        <div><span>Dhuhr</span><b>12:31</b><i class="ok"></i></div>
        <div><span>ʿAṣr</span><b>3:53</b><i class="ok"></i></div>
        <div class="nx"><span>Maghrib</span><b>6:21</b><i class="nx"></i></div>
        <div><span>ʿIshāʾ</span><b>7:35</b><i></i></div>
      </div>
    </div>
    <div class="w-sm">
      <div class="w-top">NEXT PRAYER<span>Lagos</span></div>
      <div style="margin-top:16px;font-size:32px;font-weight:700;color:#fff">Maghrib</div>
      <div style="margin-top:6px;font-size:19px;font-weight:700;color:#f1d59e">6:21 pm <span style="color:rgba(245,240,231,.7);font-size:16px">· 42m</span></div>
      <div class="dots" style="margin-top:auto"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i></div>
    </div>
    <div class="w-lock">
      <div class="w-top">LOCK SCREEN<span>iOS 16+</span></div>
      <div class="lk-row">
        <div class="lk-circ">
          <svg style="position:absolute;inset:0" viewBox="0 0 74 74">
            <circle cx="37" cy="37" r="32" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="5"/>
            <circle cx="37" cy="37" r="32" fill="none" stroke="#f1d59e" stroke-width="5" stroke-linecap="round" stroke-dasharray="201" stroke-dashoffset="62" transform="rotate(-90 37 37)"/>
          </svg>
          <b>42m</b>
        </div>
        <div class="lk-rect"><b>Maghrib</b><span>6:21 pm · 42m</span></div>
      </div>
      <div class="lk-in">✦ Maghrib · 6:21 pm</div>
    </div>
  </div>
</div>

<script>
function ticks(id){
  var g = document.getElementById(id), s = '';
  for(var i=0;i<12;i++){
    var a = (i*30 - 90)*Math.PI/180, r1=124, r2=131;
    s += '<line x1="'+(156+Math.cos(a)*r1).toFixed(1)+'" y1="'+(156+Math.sin(a)*r1).toFixed(1)+'" x2="'+(156+Math.cos(a)*r2).toFixed(1)+'" y2="'+(156+Math.sin(a)*r2).toFixed(1)+'" stroke="'+(i%3===0?'rgba(241,213,158,.42)':'rgba(245,240,231,.2)')+'" stroke-width="'+(i%3===0?2.4:1.4)+'" stroke-linecap="round"/>';
  }
  g.innerHTML = s;
}
ticks('wt1'); ticks('wt2');
</script>
</body></html>`;

const htmlPath = path.join(TMP, 'watches.html');
fs.writeFileSync(htmlPath, HTML, 'utf8');

const worker = path.join(TMP, 'cap.js');
fs.writeFileSync(
  worker,
  `
const fs = require('fs');
const path = require('path');
module.exports = async function (page) {
  const outDir = process.argv[3];
  await page.size(1376, 1850, 2);
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  await page.wait(700);
  const ids = ['wear-trio', 'apple-watch-trio', 'ios-widgets', 'wear-prayer', 'wear-tasbih', 'wear-qibla', 'aw-prayer', 'aw-tasbih', 'aw-qibla'];
  for (const id of ids) {
    const raw = await page.eval('JSON.stringify((function(){var r=document.getElementById(' + JSON.stringify(id) + ').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})())');
    const rect = JSON.parse(raw);
    const res = await page.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, scale: 1 }
    });
    fs.writeFileSync(path.join(outDir, id + '.png'), Buffer.from(res.result.data, 'base64'));
  }
};
`,
  'utf8'
);

const url = 'file:///' + htmlPath.replace(/\\/g, '/').replace(/ /g, '%20');
execFileSync('node', [path.join(ROOT, 'tools', 'cdp.js'), worker, TMP], {
  stdio: 'inherit',
  env: Object.assign({}, process.env, { CDP_ORIGIN: url })
});

/* Convert high-res PNGs to crisp WebP in docs/guide/shots/watch/ */
execFileSync(
  'python',
  [
    '-I',
    '-c',
    `
import os, glob
from PIL import Image
for p in glob.glob(r'${TMP}/*.png'):
    name = os.path.splitext(os.path.basename(p))[0]
    im = Image.open(p)
    im.save(os.path.join(r'${OUT}', name + '.webp'), 'WEBP', quality=90, method=6)
    print('saved', name + '.webp', im.size)
`
  ],
  { stdio: 'inherit' }
);
