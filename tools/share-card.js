/* Draws tools/share-card.html into docs/guide/shots/share.jpg, the picture a shared link shows. */
const fs = require('fs'),
  path = require('path');
module.exports = async (page) => {
  await page.size(1200, 630, 1);
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  await page.wait(900);
  await page.eval('document.fonts.ready.then(() => true)');
  const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  fs.writeFileSync(path.join(__dirname, '../docs/guide/shots/share.jpg'), Buffer.from(r.result.data, 'base64'));
};
