/* What the journey says: each place with its own prayer time, the line over the earth, and the hadith. Nothing is typed here that
   the last film's page does not already hold: the times are worked out by the app's own engine there (film.js, WHERE), and the
   hadith is taken from that page as it stands.
     CDP_ORIGIN=- node tools/cdp.js tools/promo/field/names.js build/field <port>     writes words/at-*.png, line.png, cities.png, hadith.png */
const fs = require('fs'),
  path = require('path');
module.exports = async (page) => {
  const OUT = path.resolve(process.argv[3], 'words'),
    at = (f) => 'file:///' + encodeURI(path.join(__dirname, '../../..', f).replace(/\\/g, '/'));
  const load = async (u, what) => {
    await page.send('Page.navigate', { url: u });
    for (let i = 0; i < 80 && !(await page.eval(what).catch(() => false)); i++) await page.wait(200);
  };
  await page.size(1920, 1080, 1);
  await load(at('tools/promo/film.html') + '?render', '!!window.TIMES');
  const from = JSON.parse(
    await page.eval(
      `JSON.stringify({at:[].map.call(document.querySelectorAll('.at'),function(e){return[e.querySelector('b').textContent,e.querySelector('span').textContent]}),h:['har','hen','href'].map(function(c){return document.querySelector('#hadith .'+c).textContent.trim()})})`
    )
  );
  const face = (n, f, r) => `@font-face{font-family:${n};src:url("${at(f)}");${r || ''}}`,
    Q = (f, r) => face('Q', 'web/fonts/Quicksand-400-700-' + f + '.woff2', 'font-weight:400 700;' + r);
  const html = `<!doctype html><meta charset="utf-8"><style>
    ${Q('latin', '')}${Q('latin-ext', 'unicode-range:U+0100-02FF,U+1E00-1EFF')}
    ${face('R', 'docs/guide/fonts/ArefRuqaa-arabic.woff2')}${face('A', 'web/fonts/Amiri-400-arabic.woff2')}
    html,body{margin:0;background:transparent}body{font-family:Q;color:#fbf6ea;-webkit-font-smoothing:antialiased}
    .p{position:absolute;left:0;height:52px;line-height:52px;padding:0 6px;font-size:22px;font-weight:500;white-space:nowrap;color:#eee3cb}
    .p b{color:#fbf6ea;font-weight:700;margin-right:12px}.p i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#f3d289;margin-right:13px;vertical-align:3px}
    .m{position:absolute;left:0;width:1100px;text-align:center;padding:10px 0}
    #line b{display:block;font-weight:600;font-size:38px;line-height:54px}#line span{display:block;font:82px/1.62 R;color:#ecc877}
    #cities{font-weight:600;font-size:34px;line-height:46px}#cities b{color:#ecc877;font-weight:600}
    #hadith .har{font:54px/1.9 A;color:#f6d998}#hadith .hen{font-size:27px;line-height:40px;font-weight:600;width:860px;margin:6px auto 0}#hadith .href{font-size:19px;line-height:34px;font-weight:600;color:#e9c784;margin-top:12px}</style>
    ${from.at.map((w, i) => `<div class="p" id="at-${w[0]}" style="top:${i * 60}px"><i></i><b>${w[0]}</b>${w[1]}</div>`).join('')}
    <div class="m" id="line" style="top:640px"><b>Somewhere it is always time to remember Allah</b><span lang="ar" dir="rtl">سُبْحَانَهُ وَتَعَالَى</span></div>
    <div class="m" id="cities" style="top:880px">34,000 cities.<br><b>One of them is yours.</b></div>
    <div class="m" id="hadith" style="top:1010px"><div class="har" lang="ar" dir="rtl">${from.h[0]}</div><div class="hen">${from.h[1]}</div><div class="href">${from.h[2]}</div></div>`;
  const f = path.join(OUT, 'names.html');
  fs.writeFileSync(f, html);
  await page.size(1100, 1400, 3);
  await load('file:///' + encodeURI(f.replace(/\\/g, '/')), '!!document.getElementById("hadith")');
  await page.wait(800);
  await page.eval('document.fonts.ready.then(function(){return 1})');
  await page.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const id of from.at.map((w) => 'at-' + w[0]).concat('line', 'cities', 'hadith')) {
    const b = JSON.parse(
      await page.eval(
        `(function(){var b=document.getElementById('${id}').getBoundingClientRect();return JSON.stringify({x:b.left,y:b.top,width:b.width,height:b.height,scale:1})})()`
      )
    );
    const r = await page.send('Page.captureScreenshot', { format: 'png', clip: b, captureBeyondViewport: true });
    fs.writeFileSync(path.join(OUT, id + '.png'), Buffer.from(r.result.data, 'base64'));
  }
  console.log(from.at.map((w) => w.join(' ')).join(' | '));
};
