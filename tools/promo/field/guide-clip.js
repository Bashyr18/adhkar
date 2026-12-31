/* The guide on a tablet, for the end of the film: its opening, then a look inside the app. What changes from month to month (the fund,
   the count of downloads) is left out, for the film stays as it is for years.
     CDP_GPU=1 CDP_ORIGIN=http://localhost:PORT/guide/ node tools/cdp.js tools/promo/field/guide-clip.js build/field/app/end-guide CDPPORT */
const fs = require('fs'),
  path = require('path');
module.exports = async (page) => {
  const out = process.argv[3],
    N = +process.env.FRAMES || 258;
  fs.mkdirSync(out, { recursive: true });
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await page.size(1112, 834, 2.5);
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  for (let i = 0; i < 40 && !(await page.eval('document.readyState==="complete"').catch(() => false)); i++)
    await page.wait(200);
  await page.eval(
    `(function(){document.documentElement.dataset.theme='dark';var s=document.createElement('style');s.textContent='#mac,#film,#d-donate,.teaser,.by i,#count{display:none!important}html{scroll-behavior:auto!important}::-webkit-scrollbar{display:none}';document.head.appendChild(s);return 1})()`
  );
  await page.wait(2500);
  const to = await page.eval(`document.querySelector('#tour').getBoundingClientRect().top+scrollY-20`);
  const ease = (u) => ((u = Math.min(1, Math.max(0, u))), u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  /* once over the way, so that every picture on it has come */
  for (let y = 0; y <= to; y += 500) {
    await page.eval(`scrollTo(0,${y});1`);
    await page.wait(250);
  }
  await page.eval('scrollTo(0,0);1');
  await page.wait(1200);
  for (let i = 0; i < N; i += +process.env.STEP || 1) {
    await page.eval(`scrollTo(0,${to}*(${ease((i / 30 - 3.4) / 1.9)}));1`);
    const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
    fs.writeFileSync(path.join(out, String(i).padStart(4, '0') + '.jpg'), Buffer.from(r.result.data, 'base64'));
  }
};
