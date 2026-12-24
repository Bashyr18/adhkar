/* Pictures of the guide itself: cover.png for the README (tools/readme_images.py), and the whole page at a phone's and a
   computer's width for looking over.
     CDP_ORIGIN=file:///…/docs/guide/index.html node tools/cdp.js tools/guide-preview.js build/preview */
const fs = require('fs'),
  path = require('path');
module.exports = async (page) => {
  const out = process.argv[3];
  fs.mkdirSync(out, { recursive: true });
  const save = async (name, more) => {
    const r = await page.send('Page.captureScreenshot', { format: 'png', ...more });
    fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(r.result.data, 'base64'));
    console.log('preview', name);
  };
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const [name, w, h] of [
    ['cover', 1440, 900],
    ['phone', 390, 844],
    ['small', 320, 640]
  ]) {
    await page.size(w, h, name === 'cover' ? 1.5 : 1);
    await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
    await page.wait(1500);
    if (name === 'cover') await save('cover');
    await page.eval("document.querySelectorAll('img').forEach(i=>i.loading='eager');1");
    await page.wait(1500);
    const tall = await page.eval('document.documentElement.scrollHeight');
    await save(name + '-page', {
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: w, height: tall, scale: name === 'cover' ? 0.5 : 1 }
    });
  }
};
