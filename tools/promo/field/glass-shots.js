/* The storm drawn back into the phone, and in through its glass again (promo/film.js, WHOLE), as frames beside the others:
     CDP_GPU=1 CDP_ORIGIN='file:///…/tools/promo/film.html?render&whole&w=../field/wd&wf=15' FPS=15 SIZE=960x540 \
       node tools/cdp.js tools/promo/field/glass-shots.js build/field/wd/glass PORT */
const fs = require('fs'),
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
    const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 98, optimizeForSpeed: true });
    fs.writeFileSync(f, Buffer.from(r.result.data, 'base64'));
    n++;
  }
  console.log(n, 'frames; pictures not there:', await page.eval('(window.MISSING||0)+" "+(window.LOST||"")'));
};
