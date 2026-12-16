/* Renders the journal scene (tools/art/notebook.html) and saves PNGs; tools/art/notebook.py packs them as WebP.
   It needs the graphics card, so it starts its own Edge: node tools/art/notebook.js <outdir> [jobs.json] */
const { spawn } = require('child_process'),
  fs = require('fs'),
  path = require('path'),
  http = require('http');
const EDGE = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
].find(fs.existsSync);
const out = path.resolve(process.argv[2]),
  PORT = 9511;
const all = [];
for (const leather of ['brown', 'green', 'indigo'])
  for (const light of ['dawn', 'day', 'sunset', 'night']) all.push({ light, leather, w: 720, h: 600, n: 1400 });
const jobs = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : all;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const json = (u) =>
  new Promise((ok, no) =>
    http
      .get(u, (r) => {
        let s = '';
        r.on('data', (d) => (s += d)).on('end', () => ok(JSON.parse(s)));
      })
      .on('error', no)
  );
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const file = 'file:///' + path.join(__dirname, 'notebook.html').replace(/\\/g, '/').replace(/ /g, '%20');
  const ch = spawn(
    EDGE,
    [
      '--headless=new',
      '--no-first-run',
      '--remote-debugging-port=' + PORT,
      '--user-data-dir=' + path.join(process.env.TEMP, 'adhkar-art'),
      file
    ],
    { stdio: 'ignore' }
  );
  let t;
  for (let i = 0; i < 40 && !t; i++) {
    await wait(250);
    t = await json(`http://127.0.0.1:${PORT}/json`).then(
      (l) => l.find((x) => /notebook\.html/.test(x.url)),
      () => null
    );
  }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pend = {};
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (pend[d.id]) pend[d.id](d);
  };
  const send = (method, params) =>
    new Promise((r) => ((pend[++id] = r), ws.send(JSON.stringify({ id, method, params }))));
  await wait(500);
  try {
    for (const j of jobs) {
      const s = Date.now();
      const r = await send('Runtime.evaluate', {
        expression: `render(${JSON.stringify(j.light)},${JSON.stringify(j.leather)},${j.w},${j.h},${j.n},${JSON.stringify(j.cam || null)})`,
        awaitPromise: true,
        returnByValue: true
      });
      const v = r.result.result.value;
      if (!v) throw Error(JSON.stringify(r.result.exceptionDetails || r).slice(0, 1500));
      fs.writeFileSync(
        path.join(out, (j.name || j.light + '-' + j.leather) + '.png'),
        Buffer.from(v.split(',')[1], 'base64')
      );
      console.log(j.light, j.leather, Math.round((Date.now() - s) / 100) / 10 + 's');
    }
  } finally {
    await send('Browser.close');
    ch.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
