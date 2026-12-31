// The day drawn across Today's sky with a finger. A real touch is used: only a touch first belongs to the part it came
// down on, and a mouse never shows what goes wrong when the sky takes it over. It must follow the finger from the first
// pull to the last, from the sun along its curve as well, leave a plain up or down to the page, and pass from Fajr to the
// night without a jump. Run through tools/cdp.js, origin web/index.html. LANG_=ar for Arabic.
const assert = require('node:assert/strict');
module.exports = async function (p) {
  const ar = process.env.LANG_ === 'ar',
    ev = (x) => p.eval(x);
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `if(!localStorage.getItem('adhkar.v10'))localStorage.setItem('adhkar.v10', JSON.stringify({v:10,profile:{name:'Test',onboarded:true,since:'2026-01-01'},prefs:{lang:'${ar ? 'ar' : 'en'}'},loc:{lat:51.5,lng:-0.12,name:'London',city:'London',country:'United Kingdom',src:'city',tz:0}}));
      (()=>{const D=Date,off=new D(2026,11,31,11,30).getTime()-D.now();window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+off)}static now(){return D.now()+off}}})()`
  });
  await p.size(390, 844, 1);
  await p.open();
  await p.wait(5000);
  const touch = (type, x, y) =>
      p.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }),
    box = (q) =>
      ev(
        `(()=>{const r=document.querySelector('${q}').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,l:r.left,t:r.top,w:r.width,h:r.height}})()`
      ),
    clock = () => ev(`(document.querySelector('.sk-clock')||{}).textContent||''`),
    now = async () => {
      await ev('A.skyNow();scrollTo(0,0);1');
      await p.wait(400);
    };
  await ev(`document.querySelector('[data-sky]').scrollIntoView({block:'center'});1`);
  /* pulled from (x, y) by (dx, dy): how many different hours were shown on the way */
  const pull = async (x, y, dx, dy, n) => {
    const seen = new Set(),
      from = await ev('scrollY');
    await touch('touchStart', x, y);
    for (let i = 1; i <= n; i++) {
      await touch('touchMove', x + (dx * i) / n, y + (dy * i) / n);
      await p.wait(24);
      seen.add(await clock());
    }
    await touch('touchEnd');
    return { hours: seen.size, moved: Math.abs((await ev('scrollY')) - from) };
  };
  const sun = await box('[data-sky-sun] b');
  for (const [what, dx, dy] of [
    ['level', 130, 0],
    ['up and along', 90, -110],
    ['down and along', -90, 100]
  ]) {
    const r = await pull(sun.x, sun.y, dx, dy, 20);
    assert.ok(r.hours > 12, `the sun, ${what}: followed for ${r.hours} of 20 steps`);
    assert.equal(r.moved, 0, `the sun, ${what}: the page stayed`);
    await ev('A.skyNow();1');
    await p.wait(300);
  }
  /* a second finger resting on the picture changes nothing: when both are lifted, the day comes back to now by itself */
  const two = (type, ...at) =>
    p.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
  await two('touchStart', [sun.x, sun.y]);
  for (let i = 1; i <= 10; i++) await two('touchMove', [sun.x + i * 8, sun.y]);
  await two('touchStart', [sun.x + 80, sun.y], [sun.x + 20, sun.y + 60]);
  await two('touchMove', [sun.x + 90, sun.y], [sun.x + 20, sun.y + 60]);
  await two('touchEnd');
  assert.ok(await ev(`!!document.querySelector('.sky.looking')`), 'two fingers: another hour is shown');
  for (let i = 0; i < 24 && (await ev(`!!document.querySelector('.sky.looking')`)); i++) await p.wait(500);
  assert.ok(!(await ev(`!!document.querySelector('.sky.looking')`)), 'two fingers: the day came back to now');

  const sky = await box('[data-sky]'),
    plain = await pull(sky.l + sky.w * 0.2, sky.t + sky.h * 0.6, 4, -160, 16);
  assert.ok(plain.hours <= 1 && plain.moved > 40, `up and down is the page's: ${JSON.stringify(plain)}`);
  await now();
  await ev(`document.querySelector('[data-sky]').scrollIntoView({block:'center'});
    window.eye=async (b)=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+b)).blob()),c=eye.c||(eye.c=document.createElement('canvas')),g=c.getContext('2d',{willReadFrequently:true});c.width=22;c.height=14;g.drawImage(i,0,0,22,14);return Array.from(g.getImageData(0,0,22,14).data)};
    document.head.insertAdjacentHTML('beforeend','<style>.sky *{animation-play-state:paused!important}.sky .times,.sky .next,.sky [data-sky-cdl]{visibility:hidden}</style>');1`);
  /* the whole day, a little at a time, and what the eye sees of each step */
  const s = await box('[data-sky]'),
    clip = { x: s.l, y: s.t, width: s.w, height: s.h - 60, scale: 1 },
    look = async () => ev(`eye('${(await p.send('Page.captureScreenshot', { format: 'png', clip })).result.data}')`),
    steps = [];
  const y = s.t + s.h * 0.45,
    left = s.l + 8,
    right = s.l + s.w - 8;
  /* back to before Fajr, then on through the day and into the night, taking hold again at each side of the picture */
  const go = ar ? -1 : 1,
    near = go > 0 ? left : right,
    far = go > 0 ? right : left;
  for (let i = 0; i < 2; i++) {
    await touch('touchStart', far, y);
    for (let k = 1; k <= 24; k++) await touch('touchMove', far + ((near - far) * k) / 24, y);
    await p.wait(120); /* held still, so that it does not run on */
    await touch('touchMove', near, y);
    await touch('touchEnd');
    await p.wait(450);
  }
  let was = await look();
  for (let hand = 0; hand < 3; hand++) {
    await touch('touchStart', near, y);
    for (let k = 0; k <= 62; k++) {
      await touch('touchMove', near + ((far - near) * k) / 62, y);
      const is = await look();
      let most = 0,
        sum = 0;
      for (let i = 0; i < is.length; i++) {
        const d = Math.abs(is[i] - was[i]);
        sum += d;
        if (d > most) most = d;
      }
      steps.push({ at: await clock(), mean: +(sum / is.length).toFixed(2), most });
      if (process.env.SHOW) console.log(steps.length, JSON.stringify(steps[steps.length - 1]));
      was = is;
    }
    await p.wait(120);
    await touch('touchMove', far, y);
    await touch('touchEnd');
    await p.wait(450);
  }
  /* a jump is a step far greater than those on either side of it */
  const jumps = steps.filter((a, i) => {
    const near = steps
      .slice(Math.max(0, i - 4), i + 5)
      .map((b) => b.mean)
      .sort((m, n) => m - n);
    return i > 2 && a.mean > 2.2 && a.mean > 2.4 * near[near.length >> 1];
  });
  assert.equal(jumps.length, 0, 'the sky jumps at ' + JSON.stringify(jumps));
  console.log(
    `The day follows the finger, ${steps.length} steps from ${steps[0].at} to ${steps[steps.length - 1].at} without a jump`
  );
};
