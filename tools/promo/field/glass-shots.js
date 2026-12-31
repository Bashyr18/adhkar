/* The storm drawn back into the phone, and in through its glass again (promo/film.js, WHOLE), as frames beside the others:
     CDP_GPU=1 CDP_ORIGIN='file:///…/tools/promo/film.html?render&whole&w=../field/wd&wf=15' FPS=15 SIZE=960x540 \
       node tools/cdp.js tools/promo/field/glass-shots.js build/field/wd/glass PORT */
const fs = require('fs'),
  { execFileSync } = require('child_process'),
  path = require('path');
module.exports = async (page) => {
  const out = process.argv[3],
    FPS = +process.env.FPS || 30,
    [W] = (process.env.SIZE || '3840x2160').split('x').map(Number);
  fs.mkdirSync(out, { recursive: true });
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: W,
    height: (W * 9) / 16,
    deviceScaleFactor: 1,
    mobile: false
  });
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  for (let i = 0; i < 80 && !(await page.eval('!!window.render').catch(() => false)); i++) await page.wait(250);
  await page.eval('document.fonts.ready.then(function(){return 1})');
  let n = 0;
  for (let i = Math.round((35.8 + 12) * FPS); i <= Math.round((46.8 + 12) * FPS); i++) {
    const f = path.join(out, String(i).padStart(5, '0') + '.jpg');
    if (fs.existsSync(f)) continue;
    await page.eval(`render(${i / FPS})`);
    /* at 4K one picture is more than the line to the browser carries: it comes in strips, laid together after */
    const strips = W > 2000 ? 8 : 1,
      h = (W * 9) / 16 / strips,
      parts = [];
    for (let k = 0; k < strips; k++) {
      const r = await page.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: strips > 1 ? 100 : 98,
        optimizeForSpeed: true,
        clip: { x: 0, y: k * h, width: W, height: h, scale: 1 }
      });
      parts.push(Buffer.from(r.result.data, 'base64'));
    }
    if (strips === 1) fs.writeFileSync(f, parts[0]);
    else {
      parts.forEach((b, k) => fs.writeFileSync(f + '.' + k, b));
      execFileSync('ffmpeg', [
        '-v',
        'error',
        '-y',
        ...parts.flatMap((b, k) => ['-f', 'mjpeg', '-i', f + '.' + k]),
        '-filter_complex',
        'vstack=inputs=' + strips,
        '-q:v',
        '1',
        '-qmin',
        '1',
        f
      ]);
      parts.forEach((b, k) => fs.unlinkSync(f + '.' + k));
    }
    n++;
  }
  console.log(n, 'frames; pictures not there:', await page.eval('(window.MISSING||0)+" "+(window.LOST||"")'));
};
