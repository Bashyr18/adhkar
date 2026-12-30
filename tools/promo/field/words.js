/* The film's few words and its end, set in the app's own letters on nothing, three pixels to one:
     CDP_ORIGIN=- node tools/cdp.js tools/promo/field/words.js build/field <port>     writes words/N.png and words/end.png */
const fs = require('fs'),
  path = require('path');
const WORDS = [
  'It begins with a word.',
  'It knows your hour.',
  'Your weather.',
  'A little, every day.',
  'Your month.',
  'What you need to know.',
  'When you need to rest.',
  'Wherever you are.'
];
module.exports = async (page) => {
  const OUT = path.resolve(process.argv[3], 'words'),
    at = (f) => 'file:///' + path.join(__dirname, '../../..', f).replace(/\\/g, '/');
  fs.mkdirSync(OUT, { recursive: true });
  const face = (f, r) =>
    `@font-face{font-family:Q;src:url("${at('web/fonts/Quicksand-400-700-' + f + '.woff2')}");font-weight:400 700;${r}}`;
  const html = `<!doctype html><meta charset="utf-8"><style>
    ${face('latin', '')}${face('latin-ext', 'unicode-range:U+0100-02FF,U+1E00-1EFF')}
    html,body{margin:0;background:transparent}body{font-family:Q;color:#fbf6ea;-webkit-font-smoothing:antialiased}
    .w{position:absolute;left:0;height:60px;line-height:60px;padding:0 6px;font-size:33px;font-weight:600;white-space:nowrap;letter-spacing:.002em}
    #e{position:absolute;left:0;top:700px;width:440px;padding:6px}#e img{width:92px;display:block;border-radius:22px}
    #e b{display:block;font-size:68px;line-height:76px;font-weight:700;margin:20px 0 10px;letter-spacing:-.01em}
    #e p{margin:0;font-size:25px;line-height:36px;font-weight:500;color:#eee3cb}#e p+p{color:#e9c784;font-weight:600;margin-top:8px}</style>
    ${WORDS.map((w, i) => `<div class="w" id="w${i}" style="top:${i * 70}px">${w}</div>`).join('')}
    <div id="e"><img src="${at('docs/guide/logo.webp')}"><b>Adhkār</b><p>Qurʾān, adhkār and<br>what you need to know.</p><p>Free, and yours.</p></div>`;
  const f = path.join(OUT, 'words.html');
  fs.writeFileSync(f, html);
  await page.size(700, 1100, 3);
  await page.send('Page.navigate', { url: 'file:///' + f.replace(/\\/g, '/') });
  for (let i = 0; i < 60 && !(await page.eval('!!document.getElementById("e")').catch(() => false)); i++)
    await page.wait(200);
  await page.wait(800);
  await page.eval('document.fonts.ready.then(function(){return 1})');
  await page.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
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
