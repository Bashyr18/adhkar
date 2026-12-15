/* Renders tools/promo/ad.html (the film) to video, frame by frame, through tools/cdp.js (headless Edge).
     STILLS="1,8,15" CDP_ORIGIN=file:///…/ad.html?render node tools/cdp.js tools/promo/render.js <outdir>
       saves those seconds as JPEGs, for checking;
     CDP_ORIGIN=file:///…/ad.html?render node tools/cdp.js tools/promo/render.js <outdir>
       pipes every frame (30 a second) to ffmpeg as <outdir>/video.mp4, and writes the film's sound cues to
       <outdir>/sfx.json (tools/promo/film.sh adds the sound). ?feed and ?land draw the 4:5 and 16:9 shapes. */
const path = require('path'),
  fs = require('fs'),
  { spawn } = require('child_process');
module.exports = async (page) => {
  const out = process.argv[3];
  await page.size(1920, 1080, 1);
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  for (let i = 0; i < 80; i++) {
    await page.wait(250);
    try { if (await page.eval('!!window.render')) break; } catch (e) {}
  }
  /* the film's own size: portrait or landscape; DPR=2 renders native 4K UHD (3840x2160) from a 1920x1080 stage */
  const DPR = Math.max(1, Number(process.env.DPR || 1));
  const dim = await page.eval('[document.getElementById("stage").offsetWidth, document.getElementById("stage").offsetHeight]');
  await page.size(dim[0], dim[1], DPR);
  await page.wait(300);
  /* every font and image ready before the first frame */
  await page.eval(`(async function(){await document.fonts.ready;await Promise.all([].map.call(document.images,function(i){return i.decode().catch(function(){})}));
    await Promise.all(['700 30px Quicksand','400 40px Amiri','400 40px "Amiri Quran"'].map(function(f){return document.fonts.load(f,'أبج abc')}));return 1})()`);
  const shot = async (t, q) => {
    await page.eval(`window.render(${t});1`);
    const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: q, optimizeForSpeed: DPR > 1 });
    return Buffer.from(r.result.data, 'base64');
  };
  if (process.env.STILLS) {
    for (const s of process.env.STILLS.split(',')) fs.writeFileSync(path.join(out, 'still-' + s + '.jpg'), await shot(+s, 88));
    return;
  }
  const FPS = 30,
    dur = await page.eval('window.DUR'),
    total = Math.round(dur * FPS),
    seg = (process.env.SEG || '').split(':').map(Number),
    f0 = Number.isFinite(seg[0]) && process.env.SEG ? seg[0] : 0,
    f1 = Number.isFinite(seg[1]) && process.env.SEG ? Math.min(total, seg[1]) : total,
    outFile = process.env.OUT_FILE || 'video.mp4',
    preset = DPR > 1 ? 'fast' : 'slow',
    crf = DPR > 1 ? '17' : '15',
    jq = DPR > 1 ? 90 : 95;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', preset, '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, outFile)], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const buf = await shot(f / FPS, jq);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - f0) % 30 === 0) console.log(outFile, 'frame', f, '/', f1, Math.round((Date.now() - t0) / 1000) + 's');
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(outFile + ':', f1 - f0, 'frames in', Math.round((Date.now() - t0) / 1000) + 's');
  /* the sound cues the film publishes (window.SFX), for tools/promo/sfx.py */
  if (f0 === 0) fs.writeFileSync(path.join(out, 'sfx.json'), (await page.eval('JSON.stringify(window.SFX||[])')) || '[]');
};
