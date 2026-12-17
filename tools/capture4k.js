/* A large page as PNG: taken in bands and joined, because a browser reply of more than a few megabytes is dropped. */
const fs = require('fs');
const { execFileSync } = require('child_process');
const BAND = 240;

module.exports = async (page, file, w, h) => {
  const parts = [];
  for (let y = 0; y < h; y += BAND) {
    const r = await page.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y, width: w, height: Math.min(BAND, h - y), scale: 1 }
    });
    const p = file + '.' + parts.length + '.part';
    fs.writeFileSync(p, Buffer.from(r.result.data, 'base64'));
    parts.push(p);
  }
  execFileSync(
    'python',
    [
      '-I',
      '-c',
      `import sys
from PIL import Image
ims=[Image.open(p).convert('RGB') for p in sys.argv[2:]]
o=Image.new('RGB',(ims[0].width,sum(i.height for i in ims)))
y=0
for i in ims:
    o.paste(i,(0,y)); y+=i.height
o.save(sys.argv[1],'PNG',compress_level=9)`,
      file,
      ...parts
    ],
    { stdio: 'inherit' }
  );
  parts.forEach((p) => fs.unlinkSync(p));
};
