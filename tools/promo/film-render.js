/* Steps tools/promo/film.html through headless Edge into ffmpeg.
     STILLS="1,8.5" … saves those seconds as JPEGs;  SEG=from:to OUT_FILE=part-0.mp4 … renders those frames.
     CDP_GPU=1 CDP_ORIGIN=file:///…/film.html?render node tools/cdp.js tools/promo/film-render.js <outdir> <port> */
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FPS = +process.env.FPS || 60;
const [W, H] = (process.env.SIZE || '2560x1440').split('x').map(Number);
module.exports = async (page) => {
  const out = process.argv[3];
  await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  for (let i = 0; i < 80; i++) {
    await page.wait(250);
    if (await page.eval('!!window.render').catch(() => false)) break;
  }
  await page.eval(`(async function(){
    await Promise.all(['700 80px Quicksand','600 40px Quicksand','400 80px Amiri'].map(function(f){return document.fonts.load(f,'أبج abc ʿāḥ')}));
    await document.fonts.ready;
    await Promise.all([].filter.call(document.images,function(i){return i.src}).map(function(i){return i.decode().catch(function(){})}));return 1})()`);
  const shot = async (t, quality) => {
    await page.eval(`render(${t})`);
    const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality, optimizeForSpeed: true });
    return Buffer.from(r.result.data, 'base64');
  };
  const t0 = Date.now();
  if (process.env.SFX_OUT) fs.writeFileSync(process.env.SFX_OUT, await page.eval('JSON.stringify(window.SFX)'));
  if (process.env.STILLS) {
    const list = process.env.STILLS.split(',');
    for (const s of list) fs.writeFileSync(path.join(out, 's-' + (+s).toFixed(2).padStart(6, '0') + '.jpg'), await shot(+s, 92));
    const lost = await page.eval('window.MISSING||0');
    if (lost) console.log(lost, 'pictures were not there; one of them:', await page.eval('window.LOST'));
    console.log(list.length, 'stills,', Math.round((Date.now() - t0) / list.length), 'ms each');
    return;
  }
  const [f0, f1] = process.env.SEG.split(':').map(Number);
  /* the frames arrive as full-range JPEG; the film is standard HD colour (BT.709) and says so, so no player dulls it */
  /* a page that names its FAST stretches gets a shutter there: each frame the mean of SUB instants over half its time */
  const fast = JSON.parse(await page.eval('JSON.stringify(window.FAST||[])')),
    SUB = +process.env.SUB || (fast.length ? 4 : 1);
  const ff = spawn(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS * SUB), '-c:v', 'mjpeg', '-i', '-',
      '-vf', (SUB > 1 ? `tmix=frames=${SUB},select='eq(mod(n,${SUB}),${SUB - 1})',` : '') + 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p',
      '-r', String(FPS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-g', '120',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      path.join(out, process.env.OUT_FILE)],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );
  for (let f = f0; f < f1; f++) {
    const t = f / FPS,
      moving = fast.some((x) => t >= x[0] && t <= x[1]);
    let jpg;
    for (let k = 0; k < SUB; k++) {
      if (!k || moving) jpg = await shot(t + k / (2 * SUB * FPS), 98);
      if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    if ((f - f0) % 120 === 0) console.log(process.env.OUT_FILE, f - f0, '/', f1 - f0, Math.round((Date.now() - t0) / 1000) + 's');
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  /* a picture that is not there leaves the one before it standing, and nobody notices until the film is out */
  if (await page.eval('window.MISSING||0')) throw Error('missing pictures, one of them ' + (await page.eval('window.LOST')));
  console.log(process.env.OUT_FILE, 'done in', Math.round((Date.now() - t0) / 1000) + 's');
};
