/* Films the devices of stages.js, each picture as large as the film and nothing behind them:
     CDP_GPU=1 CDP_ORIGIN=- node tools/cdp.js tools/promo/field/stage.js build/field PORT      writes stage/NAME/00000.png, 30 a second
   STAGES=everywhere,end picks them; ONLY=20.5,22 takes single moments; SIZE=1280x720 for a look; PART=1/2 every second one, for two at once.
   The screens are the app's own, filmed by clips.js (app-list.js). */
const fs = require('fs'),
  http = require('http'),
  path = require('path'),
  { STAGES, at } = require('./stages');
module.exports = async (page) => {
  const root = path.resolve(process.argv[3]),
    [W, H] = (process.env.SIZE || '3840x2160').split('x').map(Number),
    only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null,
    [part, parts] = (process.env.PART || '1/1').split('/').map(Number),
    list = {};
  const pic = (clip, n) => {
    const l = (list[clip] =
      list[clip] ||
      fs
        .readdirSync(path.join(root, 'app', clip))
        .filter((f) => /^\d+\.(jpg|png)$/.test(f))
        .sort());
    return '/pic/' + clip + '/' + l[Math.min(n, l.length - 1)];
  };
  const server = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (q.method === 'POST') {
      const got = [];
      q.on('data', (d) => got.push(d));
      q.on('end', () => {
        const f = path.join(root, 'stage', u.replace(/^\/out\//, ''));
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, Buffer.concat(got));
        r.end('ok');
      });
      return;
    }
    const f = u === '/' ? path.join(__dirname, 'stage.html') : path.join(root, 'app', u.replace(/^\/pic\//, ''));
    if (!fs.existsSync(f)) return (r.writeHead(404), r.end());
    r.writeHead(200, {
      'Content-Type': f.endsWith('html') ? 'text/html' : f.endsWith('png') ? 'image/png' : 'image/jpeg'
    });
    fs.createReadStream(f).pipe(r);
  });
  await new Promise((k) => server.listen(0, '127.0.0.1', k));
  await page.size(1280, 720, 1);
  await page.send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
  for (let i = 0; i < 60 && !(await page.eval('!!window.start').catch(() => false)); i++) await page.wait(100);
  const bad = await page.eval(`start(${W},${H})`);
  if (bad) throw Error(bad);
  for (const name of (process.env.STAGES || Object.keys(STAGES).join(',')).split(',')) {
    const s = STAGES[name],
      t0 = Date.now();
    let n = 0;
    for (let i = 0; i <= Math.round((s.off - s.on) * 30); i++) {
      const t = s.on + i / 30;
      if (only ? !only.some((o) => Math.abs(o - t) < 1 / 60) : i % parts !== part - 1) continue;
      const b = at(name, t).map((x) => ({ ...x, pic: pic(x.clip, x.frame) }));
      await page.eval(
        `draw(${JSON.stringify({ sky: s.sky, low: s.low, b, to: `/out/${name}/${String(i).padStart(5, '0')}.png` })})`
      );
      n++;
    }
    console.log(name, n, 'pictures', Math.round((Date.now() - t0) / 1000) + 's');
  }
  server.close();
};
