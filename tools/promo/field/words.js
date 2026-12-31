/* The film's few words and its end, set in the app's own letters on nothing, three pixels to one:
     CDP_ORIGIN=- node tools/cdp.js tools/promo/field/words.js build/field <port>     writes words/N.png and words/end.png,
   and words/at.json: where in each line its words begin, for they rise one after the other */
const fs = require('fs'),
  path = require('path');
const WORDS = [
  'It begins with a word.',
  'It knows your hour.',
  'Your weather.',
  'A little, every day.',
  'Your Ramaḍān.',
  'What you need to know.',
  'Worth passing on.',
  'When you need to rest.',
  'On paper, too.',
  'Wherever you are.',
  'Quiet wallpapers, too.',
  'On every screen.',
  'Right on time.'
];
/* the app's own code to the guide's download part (print.js), square by square */
const QR = (() => {
  const src = fs.readFileSync(path.join(__dirname, '../../../web/js/print.js'), 'utf8'),
    [, n, b] = src.match(/en: \[\s*'https:\/\/bashyr18\.github\.io\/adhkar\/guide\/#get',\s*(\d+),\s*'([^']+)'/),
    raw = Buffer.from(b, 'base64');
  let d = '';
  for (let i = 0; i < n * n; i++) if ((raw[i >> 3] >> (7 - (i & 7))) & 1) d += `M${i % n} ${Math.floor(i / n)}h1v1h-1z`;
  return d;
})();
module.exports = async (page) => {
  const OUT = path.resolve(process.argv[3], 'words'),
    at = (f) => 'file:///' + path.join(__dirname, '../../..', f).replace(/\\/g, '/');
  fs.mkdirSync(OUT, { recursive: true });
  const face = (f, r) =>
    `@font-face{font-family:Q;src:url("${at('web/fonts/Quicksand-400-700-' + f + '.woff2')}");font-weight:400 700;${r}}`;
  const html = `<!doctype html><meta charset="utf-8"><style>
    ${face('latin', '')}${face('latin-ext', 'unicode-range:U+0100-02FF,U+1E00-1EFF')}
    html,body{margin:0;background:transparent}body{font-family:Q;color:#fbf6ea;-webkit-font-smoothing:antialiased}
    .w i{font-style:normal}.w{position:absolute;left:0;height:60px;line-height:60px;padding:0 6px;font-size:36px;font-weight:600;white-space:nowrap;letter-spacing:.002em}
    #e{position:absolute;left:0;top:940px;width:440px;padding:6px}#e img{width:92px;display:block;border-radius:22px}
    #e b{display:block;font-size:68px;line-height:76px;font-weight:700;margin:20px 0 10px;letter-spacing:-.01em}
    #e p{margin:0;font-size:25px;line-height:36px;font-weight:500;color:#eee3cb}#e p+p{color:#e9c784;font-weight:600;margin-top:8px}#e .q{display:flex;align-items:center;gap:18px;margin-top:26px;font-size:23px;font-weight:600}#e .q svg{width:150px;height:150px;border-radius:12px}</style>
    ${WORDS.map(
      (w, i) =>
        `<div class="w" id="w${i}" style="top:${i * 70}px">${w
          .split(' ')
          .map((x) => `<i>${x}</i>`)
          .join(' ')}</div>`
    ).join('')}
    <div id="e"><img src="${at('docs/guide/logo.webp')}"><b>Adhkār</b><p>Qurʾān, adhkār and<br>what you need to know.</p><p>Free, and yours.</p><div class="q"><svg viewBox="-2 -2 37 37" shape-rendering="crispEdges"><path fill="#fff" d="M-2-2h37v37h-37z"/><path fill="#14110b" d="${QR}"/></svg><span>Scan to begin</span></div></div>`;
  const f = path.join(OUT, 'words.html');
  fs.writeFileSync(f, html);
  await page.size(700, 1700, 3);
  await page.send('Page.navigate', { url: 'file:///' + f.replace(/\\/g, '/') });
  for (let i = 0; i < 60 && !(await page.eval('!!document.getElementById("e")').catch(() => false)); i++)
    await page.wait(200);
  await page.wait(800);
  await page.eval('document.fonts.ready.then(function(){return 1})');
  await page.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  fs.writeFileSync(
    path.join(OUT, 'at.json'),
    await page.eval(
      `JSON.stringify([].map.call(document.querySelectorAll('.w'),function(w){var l=w.getBoundingClientRect().left;return [].map.call(w.children,function(i){return i.getBoundingClientRect().left-l})}))`
    )
  );
  for (const id of [...WORDS.keys()].map((i) => 'w' + i).concat('e')) {
    const b = JSON.parse(
      await page.eval(
        `(function(){var b=document.getElementById('${id}').getBoundingClientRect();return JSON.stringify({x:b.left,y:b.top,width:b.width,height:b.height,scale:1})})()`
      )
    );
    const r = await page.send('Page.captureScreenshot', { format: 'png', clip: b });
    fs.writeFileSync(path.join(OUT, (id === 'e' ? 'end' : id.slice(1)) + '.png'), Buffer.from(r.result.data, 'base64'));
  }
};
