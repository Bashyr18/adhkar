/* Photographs the film's world. It needs the graphics card, so it starts its own Edge and closes it again.
     node tools/promo/world/shoot.js stills OUTDIR 1280x720 24 sunrise:0 meadow:1.5 ... */
const { spawn } = require('child_process'),
  fs = require('fs'),
  path = require('path'),
  http = require('http');
const serve = require('../../serve.js');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const [mode, out, size, n, ...rest] = process.argv.slice(2),
  [W, H] = size.split('x').map(Number),
  PORT = 9200 + (process.pid % 200),
  WEB = 5300 + (process.pid % 200);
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
  const sv = await serve(path.join(__dirname, '../../..'), WEB);
  const ch = spawn(
    EDGE,
    ['--headless=new', '--no-first-run', '--disable-extensions', '--disable-sync', '--force-high-performance-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(process.env.TEMP, 'adhkar-world', String(process.pid)), `http://localhost:${WEB}/tools/promo/world/index.html`],
    { stdio: 'ignore' }
  );
  let t;
  for (let i = 0; i < 160 && !t; i++) {
    await wait(250);
    t = await json(`http://127.0.0.1:${PORT}/json`).then(
      (l) => l.find((x) => x.url.includes('world/index.html')),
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
    new Promise((r, no) => {
      pend[++id] = r;
      ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => no(Error('no answer: ' + JSON.stringify(params).slice(0, 200))), +process.env.PATIENCE || 90000);
    });
  const run = async (e) => {
    const r = (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result;
    if (r.exceptionDetails) throw Error((r.exceptionDetails.exception?.description || JSON.stringify(r)).slice(0, 2500));
    return r.result.value;
  };
  const picture = async (e) => {
    const len = await run(`(async()=>{window.OUT=await ${e};return OUT.length})()`);
    let v = '';
    for (let at = 0; at < len; at += 4e6) v += await run(`OUT.slice(${at},${at + 4e6})`);
    return Buffer.from(v.split(',')[1], 'base64');
  };
  try {
    /* on a busy computer the page takes its time */
    for (let i = 0; i < 120 && !(await run('typeof shoot==="function"').catch(() => false)); i++) await wait(250);
    for (let i = 0; i < 6 && (await run('gl.isContextLost()')); i++) {
      await send('Page.reload', {});
      await wait(2500);
    }
    const t0 = Date.now();
    await run('window.B=begin().then(()=>1,(e)=>{window.LOG=(window.LOG||"")+e.stack;return 0});1');
    for (let i = 0; i < 40; i++) {
      await wait(500);
      if (await run('Promise.race([B,new Promise((r)=>setTimeout(()=>r(-1),50))])') !== -1) break;
    }
    await run('window.FINE=' + (+process.env.FINE || 0.98));
    console.log(await run('LOG'));
    console.log('ready', (Date.now() - t0) / 1000 + 's', await run('gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)'));
    /* film: name:from:to at FPS (30), each frame named by its place in the whole film (which opens 12 seconds before 0), those already there left alone */
    if (mode === 'film')
      for (const r of rest) {
        const [name, a, b] = r.split(':'),
          fps = +process.env.FPS || 30,
          s = Date.now();
        let made = 0;
        for (let i = Math.round(a * fps); i < Math.round(b * fps); i++) {
          const f = path.join(out, name, String(i + 12 * fps).padStart(5, '0') + '.jpg');
          fs.mkdirSync(path.dirname(f), { recursive: true });
          if (fs.existsSync(f)) continue;
          fs.writeFileSync(f + '.part', await picture(`shoot(${JSON.stringify(name)},${i / fps},${W},${H},${n},${fps},${i + 12 * fps})`));
          if (await run('!!window.VEIL')) {
            const g = path.join(out, name + '-front', path.basename(f));
            fs.mkdirSync(path.dirname(g), { recursive: true });
            fs.writeFileSync(g, await picture('VEIL'));
          }
          fs.renameSync(f + '.part', f);
          made++;
        }
        console.log(r, made, 'frames', (Date.now() - s) / 1000 + 's', 'gl error', await run('gl.getError()'));
      }
    if (mode === 'stills')
      for (const r of rest) {
        const [name, at] = r.split(':'),
          s = Date.now();
        fs.writeFileSync(path.join(out, name + '-' + at + '.png'), await picture(`still(${JSON.stringify(name)},${at},${W},${H},${n})`));
        console.log(r, (Date.now() - s) / 1000 + 's', 'gl error', await run('gl.getError()'));
      }
  } catch (e) {
    console.error(e.message);
    console.log('log', await run('window.LOG').catch(() => 'the page is busy'));
    process.exitCode = 1;
  } finally {
    await Promise.race([send('Browser.close').catch(() => 0), wait(1500)]);
    ch.kill();
    sv.close?.();
    process.exit();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
